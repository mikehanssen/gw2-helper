import { randomUUID } from 'node:crypto'
import { access, copyFile, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArcdpsIni, patchArcdpsIni } from '@shared/arcdps/ini.ts'
import type { ArcdpsIniPatch, ArcdpsIniSettings } from '@shared/arcdps/ini.ts'
import type { ArcdpsStatus, CapturedBossLists, FolderKind, LogDirSource } from '@shared/arcdps/arcdps-status.ts'
import type { ArcdpsSettingsRepository } from '@main/arcdps/arcdps-settings-repository.ts'
import { findArcdpsDll, findBottleDocumentsDir, isGw2Dir, toBottlePath } from '@main/arcdps/gw2-locator.ts'

const INI_RELATIVE_PATH = join('addons', 'arcdps', 'arcdps.ini')
/** `.bak` holds the state before the latest change; the original is kept once, before the first change. */
const BACKUP_SUFFIX = '.bak'
const ORIGINAL_BACKUP_SUFFIX = '.gw-helper-original'
const DEFAULT_LOGS_RELATIVE_PATH = join('Guild Wars 2', 'addons', 'arcdps', 'arcdps.cbtlogs')
const CBTLOGS_FOLDER = 'arcdps.cbtlogs'

export class ArcdpsError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ArcdpsError'
  }
}

export interface ArcdpsService {
  getStatus: () => Promise<ArcdpsStatus>
  /** The folder combat logs are read from, or null when it cannot be resolved. */
  getLogDir: () => Promise<string | null>
  /** `dir` null returns to auto-detection (gw2) or the ini/default folder (logs). */
  setFolder: (kind: FolderKind, dir: string | null) => Promise<ArcdpsStatus>
  setLoggingEnabled: (isEnabled: boolean) => Promise<ArcdpsStatus>
  /** Writes both ID lists to arcdps.ini; labels for IDs no longer listed are dropped. */
  setCapturedBosses: (lists: Readonly<CapturedBossLists>) => Promise<ArcdpsStatus>
}

interface ArcdpsServiceDeps {
  settings: ArcdpsSettingsRepository
  locateGw2Dir: () => Promise<string | null>
  isGameRunning: () => Promise<boolean>
  /** The OS Documents folder (arcdps's default log root outside Wine). */
  documentsDir: string
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR')
}

/** Raw bytes, or null when arcdps has not written the file yet. Other read errors are reported. */
async function readIniBytes(iniPath: string): Promise<Buffer | null> {
  try {
    return await readFile(iniPath)
  } catch (error) {
    if (isMissingFileError(error)) return null
    throw new ArcdpsError('GW Helper could not read arcdps.ini. Check that the file is not locked or read-only.')
  }
}

async function readIni(iniPath: string): Promise<ArcdpsIniSettings | null> {
  const bytes = await readIniBytes(iniPath)
  return bytes === null ? null : parseArcdpsIni(bytes.toString('utf8'))
}

/** Runs async tasks one at a time, so two edits never read the same ini and overwrite each other. */
function createSerialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve()
  return (task) => {
    const run = tail.then(task, task)
    tail = run.catch(() => undefined)
    return run
  }
}

export function createArcdpsService({
  settings,
  locateGw2Dir,
  isGameRunning,
  documentsDir
}: Readonly<ArcdpsServiceDeps>): ArcdpsService {
  const serializeWrites = createSerialQueue()

  async function resolveGw2Dir(): Promise<{ dir: string | null; source: ArcdpsStatus['gw2DirSource'] }> {
    const { gw2Dir } = await settings.find()
    if (gw2Dir !== null && (await isGw2Dir(gw2Dir))) return { dir: gw2Dir, source: 'user' }
    const located = await locateGw2Dir()
    return { dir: located, source: located === null ? null : 'auto' }
  }

  async function resolveLogDir(
    gw2Dir: string | null,
    ini: ArcdpsIniSettings | null
  ): Promise<{ dir: string | null; source: LogDirSource | null }> {
    const { logDirOverride } = await settings.find()
    if (logDirOverride !== null) return { dir: logDirOverride, source: 'override' }
    if (ini?.logPath) {
      // Under Wine the ini holds a Windows path that only exists inside the bottle.
      const logPath = (gw2Dir !== null ? toBottlePath(gw2Dir, ini.logPath) : null) ?? ini.logPath
      // arcdps may put its own arcdps.cbtlogs folder inside the custom path.
      const nested = join(logPath, CBTLOGS_FOLDER)
      return { dir: (await exists(nested)) ? nested : logPath, source: 'ini' }
    }
    if (gw2Dir === null) return { dir: null, source: null }
    const documents = (await findBottleDocumentsDir(gw2Dir)) ?? documentsDir
    return { dir: join(documents, DEFAULT_LOGS_RELATIVE_PATH), source: 'default' }
  }

  async function getStatus(): Promise<ArcdpsStatus> {
    const { dir: gw2Dir, source } = await resolveGw2Dir()
    const ini = gw2Dir === null ? null : await readIni(join(gw2Dir, INI_RELATIVE_PATH))
    const logDir = await resolveLogDir(gw2Dir, ini)
    const { customBossNames } = await settings.find()
    return {
      gw2Dir,
      gw2DirSource: source,
      isArcdpsInstalled: gw2Dir !== null && (await findArcdpsDll(gw2Dir)) !== null,
      hasConfig: ini !== null,
      isGameRunning: await isGameRunning(),
      logging: { isEnabled: ini?.isLoggingEnabled ?? null, logDir: logDir.dir, logDirSource: logDir.source },
      userIds: ini?.userIds ?? [],
      ignoreIds: ini?.ignoreIds ?? [],
      customBossNames
    }
  }

  async function writeIni(iniPath: string, bytes: Buffer, patch: Readonly<ArcdpsIniPatch>): Promise<void> {
    if (!(await exists(`${iniPath}${ORIGINAL_BACKUP_SUFFIX}`))) {
      await copyFile(iniPath, `${iniPath}${ORIGINAL_BACKUP_SUFFIX}`)
    }
    await copyFile(iniPath, `${iniPath}${BACKUP_SUFFIX}`)
    // latin1 maps every byte to one character and back, so bytes we do not touch are written back unchanged.
    const patched = Buffer.from(patchArcdpsIni(bytes.toString('latin1'), patch), 'latin1')
    const tempPath = `${iniPath}.${randomUUID()}.tmp`
    try {
      await writeFile(tempPath, patched)
      await rename(tempPath, iniPath)
    } catch (error) {
      await rm(tempPath, { force: true })
      throw error
    }
  }

  function patchIni(patch: Readonly<ArcdpsIniPatch>): Promise<ArcdpsStatus> {
    return serializeWrites(async () => {
      const { dir: gw2Dir } = await resolveGw2Dir()
      if (gw2Dir === null) throw new ArcdpsError('Choose your Guild Wars 2 folder first.')
      if (await isGameRunning()) {
        throw new ArcdpsError('Close Guild Wars 2 first. arcdps rewrites its settings when the game exits.')
      }
      const iniPath = join(gw2Dir, INI_RELATIVE_PATH)
      const bytes = await readIniBytes(iniPath)
      if (bytes === null) {
        throw new ArcdpsError('arcdps has not created its settings file yet. Start the game once with arcdps installed.')
      }
      await writeIni(iniPath, bytes, patch)
      return getStatus()
    })
  }

  return {
    getStatus,

    getLogDir: async () => {
      const { dir: gw2Dir } = await resolveGw2Dir()
      const ini = gw2Dir === null ? null : await readIni(join(gw2Dir, INI_RELATIVE_PATH))
      return (await resolveLogDir(gw2Dir, ini)).dir
    },

    setFolder: async (kind, dir) => {
      if (kind === 'gw2' && dir !== null && !(await isGw2Dir(dir))) {
        throw new ArcdpsError('That folder does not contain Gw2-64.exe. Choose the Guild Wars 2 install folder.')
      }
      await settings.update((current) =>
        kind === 'gw2' ? { ...current, gw2Dir: dir } : { ...current, logDirOverride: dir }
      )
      return getStatus()
    },

    setLoggingEnabled: (isEnabled) => patchIni({ isLoggingEnabled: isEnabled }),

    setCapturedBosses: async ({ userIds, ignoreIds, customBossNames }) => {
      const listed = new Set([...userIds, ...ignoreIds].map(String))
      const status = await patchIni({ userIds, ignoreIds })
      const names = Object.fromEntries(
        Object.entries(customBossNames).filter(([id, name]) => listed.has(id) && name.trim() !== '')
      )
      await settings.update((current) => ({ ...current, customBossNames: names }))
      return { ...status, customBossNames: names }
    }
  }
}
