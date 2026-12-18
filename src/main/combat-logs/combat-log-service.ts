import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { basename } from 'node:path'
import type { CombatLogList, CombatLogSettings, EncounterSummary, UploadStatus } from '@shared/combat-logs.ts'
import type { SecretCipher } from '@main/accounts/secret-cipher.ts'
import type { ArcdpsSettingsRepository } from '@main/arcdps/arcdps-settings-repository.ts'
import type { CombatLogRepository } from '@main/combat-logs/combat-log-repository.ts'
import { fileKey } from '@main/combat-logs/combat-log-repository.ts'
import { DpsReportError } from '@main/combat-logs/dps-report-client.ts'
import type { DpsReportClient } from '@main/combat-logs/dps-report-client.ts'
import { toEncounterSummary } from '@main/combat-logs/encounter-summary.ts'
import { isInsideLogDir, scanCombatLogs } from '@main/combat-logs/log-scanner.ts'
import type { ScanResult } from '@main/combat-logs/log-scanner.ts'
import { logger } from '@main/logger.ts'

/** dps.report allows 25 uploads per minute; spacing them keeps a bulk upload under that. */
const MIN_UPLOAD_INTERVAL_MS = 3_000
/** After a 429, wait out dps.report's one-minute window once before giving up on the file. */
const RATE_LIMIT_BACKOFF_MS = 60_000
const MAX_UPLOAD_ATTEMPTS = 2
/** Uncompressed .evtc files can be large; anything bigger is not a single encounter. */
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024
const GENERIC_UPLOAD_ERROR = 'Upload failed. Please try again.'
/** O_NOFOLLOW does not exist on Windows; there the realpath check alone guards against links. */
const OPEN_FLAGS = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)

export class CombatLogError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CombatLogError'
  }
}

export interface CombatLogService {
  list: () => Promise<CombatLogList>
  /** Queues the files for upload and returns at once; progress arrives through `onChanged`. */
  upload: (paths: readonly string[]) => Promise<CombatLogList>
  getReport: (uploadId: string) => Promise<EncounterSummary>
  setSettings: (patch: Readonly<Partial<CombatLogSettings>>) => Promise<CombatLogList>
  /** Called by the folder watcher when arcdps finishes a log. Never rejects. */
  handleLogReady: (path: string) => Promise<void>
  /** Files in the log folder changed; the next list rescans it. */
  invalidate: () => void
}

interface CombatLogServiceDeps {
  getLogDir: () => Promise<string | null>
  settings: ArcdpsSettingsRepository
  repository: CombatLogRepository
  client: DpsReportClient
  cipher: SecretCipher
  /** Something the renderer shows changed; it should list again. */
  onChanged: () => void
  /** Called with the resolved log folder on every list, so the watcher follows setting changes. */
  onLogDir?: (dir: string | null) => void
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

interface LogFileContent {
  key: string
  modifiedMs: number
  content: Uint8Array<ArrayBuffer>
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** The folder with every symlink resolved, or null when it does not exist (yet). */
async function resolveDir(dir: string | null): Promise<string | null> {
  if (dir === null) return null
  try {
    return await realpath(dir)
  } catch {
    return null
  }
}

/** Resolves symlinks so a link inside the log folder cannot point the upload at another file. */
async function toCheckedPath(realDir: string, path: string): Promise<string> {
  let realPath: string
  try {
    realPath = await realpath(path)
  } catch {
    throw new CombatLogError('That combat log no longer exists.')
  }
  if (!isInsideLogDir(realDir, realPath)) {
    throw new CombatLogError('Only combat logs in the arcdps log folder can be uploaded.')
  }
  return realPath
}

/**
 * Re-checks the path right before reading (it may have been swapped while queued) and reads it through
 * one handle, so the size, mtime and bytes all come from the same file.
 */
async function readLogFile(realDir: string, path: string): Promise<LogFileContent> {
  const realPath = await toCheckedPath(realDir, path)
  if (realPath !== path) throw new CombatLogError('That combat log was moved or replaced.')
  const handle = await open(realPath, OPEN_FLAGS)
  try {
    const info = await handle.stat()
    if (!info.isFile()) throw new CombatLogError('That combat log is not a file.')
    if (info.size > MAX_UPLOAD_BYTES) throw new CombatLogError('That combat log is too large to upload.')
    const content = await handle.readFile()
    return { key: fileKey({ path, sizeBytes: info.size, modifiedMs: info.mtimeMs }), modifiedMs: info.mtimeMs, content }
  } finally {
    await handle.close()
  }
}

function toUserMessage(error: unknown): string {
  return error instanceof DpsReportError || error instanceof CombatLogError ? error.message : GENERIC_UPLOAD_ERROR
}

export function createCombatLogService({
  getLogDir,
  settings,
  repository,
  client,
  cipher,
  onChanged,
  onLogDir,
  sleep = defaultSleep,
  now = () => Date.now()
}: Readonly<CombatLogServiceDeps>): CombatLogService {
  /** Keyed by real path, the same key `list()` uses. */
  const statuses = new Map<string, UploadStatus>()
  let queueTail: Promise<void> = Promise.resolve()
  let lastUploadStartedAt = Number.NEGATIVE_INFINITY
  let scanCache: { dir: string; result: ScanResult } | null = null
  /** Auto-upload only touches logs written after this moment, never older ones the user skipped. */
  let autoUploadSince = now()

  function setStatus(path: string, status: UploadStatus | null): void {
    if (status === null) statuses.delete(path)
    else statuses.set(path, status)
    try {
      onChanged()
    } catch (error) {
      logger.warn('Could not notify the renderer about a combat log change', error)
    }
  }

  /** A missing or unusable token never blocks an upload; it only groups uploads on dps.report. */
  async function ensureUserToken(): Promise<string | null> {
    try {
      const { encryptedUserToken } = await settings.find()
      if (encryptedUserToken !== null) return cipher.decrypt(encryptedUserToken)
      const token = await client.getUserToken()
      await settings.update((current) => ({ ...current, encryptedUserToken: cipher.encrypt(token) }))
      return token
    } catch (error) {
      logger.warn('Uploading without a dps.report user token', error)
      return null
    }
  }

  async function uploadWithBackoff(file: LogFileContent, path: string): Promise<void> {
    const { anonymous } = await settings.find()
    const userToken = await ensureUserToken()
    for (let attempt = 1; ; attempt += 1) {
      const wait = lastUploadStartedAt + MIN_UPLOAD_INTERVAL_MS - now()
      if (wait > 0) await sleep(wait)
      lastUploadStartedAt = now()
      try {
        const upload = await client.upload({ fileName: basename(path), content: file.content, userToken, anonymous })
        try {
          await repository.recordUpload(file.key, upload)
        } catch (error) {
          logger.warn('Could not save a combat log upload', error)
          throw new CombatLogError(`Uploaded to dps.report, but GW Helper could not save it: ${upload.permalink}`)
        }
        return
      } catch (error) {
        if (!(error instanceof DpsReportError && error.isRateLimited) || attempt >= MAX_UPLOAD_ATTEMPTS) throw error
        setStatus(path, { status: 'queued' })
        await sleep(RATE_LIMIT_BACKOFF_MS)
        setStatus(path, { status: 'uploading' })
      }
    }
  }

  async function uploadOne(path: string): Promise<void> {
    try {
      setStatus(path, { status: 'uploading' })
      const realDir = await resolveDir(await getLogDir())
      if (realDir === null) throw new CombatLogError('The combat log folder no longer exists.')
      const file = await readLogFile(realDir, path)
      if ((await repository.findUploads())[file.key]) {
        setStatus(path, null)
        return
      }
      await uploadWithBackoff(file, path)
      setStatus(path, null)
    } catch (error) {
      // Only the error is logged, never the token or the file path (it contains the OS user name).
      logger.warn('Combat log upload failed', error)
      setStatus(path, { status: 'error', message: toUserMessage(error) })
    }
  }

  function enqueue(path: string): void {
    const current = statuses.get(path)?.status
    if (current === 'queued' || current === 'uploading') return
    setStatus(path, { status: 'queued' })
    // uploadOne never rejects, but the guard keeps one bad run from stopping every later upload.
    queueTail = queueTail.then(() => uploadOne(path)).catch((error: unknown) => logger.warn('Upload queue error', error))
  }

  async function scan(realDir: string): Promise<ScanResult> {
    if (scanCache?.dir === realDir) return scanCache.result
    const result = await scanCombatLogs(realDir)
    scanCache = { dir: realDir, result }
    return result
  }

  async function list(): Promise<CombatLogList> {
    const logDir = await getLogDir()
    onLogDir?.(logDir)
    const { autoUpload, anonymous } = await settings.find()
    const listSettings = { autoUpload, anonymous }
    const realDir = await resolveDir(logDir)
    if (logDir === null || realDir === null) return { logDir, logs: [], isTruncated: false, settings: listSettings }

    const [scanned, uploads] = await Promise.all([scan(realDir), repository.findUploads()])
    return {
      logDir,
      isTruncated: scanned.isTruncated,
      settings: listSettings,
      logs: scanned.logs.map((log) => ({
        path: log.path,
        fileName: log.fileName,
        bossFolder: log.bossFolder,
        sizeBytes: log.sizeBytes,
        recordedAt: new Date(log.modifiedMs).toISOString(),
        upload: uploads[fileKey(log)] ?? null,
        uploadStatus: statuses.get(log.path) ?? { status: 'idle' }
      }))
    }
  }

  async function handleLogReady(path: string): Promise<void> {
    try {
      scanCache = null
      onChanged()
      const [{ autoUpload }, realDir] = await Promise.all([settings.find(), getLogDir().then(resolveDir)])
      if (!autoUpload || realDir === null) return
      const realPath = await toCheckedPath(realDir, path)
      const file = await readLogFile(realDir, realPath)
      if (file.modifiedMs < autoUploadSince) return
      if (!(await repository.findUploads())[file.key]) enqueue(realPath)
    } catch (error) {
      logger.warn('Skipped auto-upload of a combat log', error)
    }
  }

  return {
    list,

    upload: async (paths) => {
      const realDir = await resolveDir(await getLogDir())
      if (realDir === null) throw new CombatLogError('No combat log folder is set up yet.')
      const realPaths = await Promise.all(paths.map((path) => toCheckedPath(realDir, path)))
      for (const realPath of realPaths) enqueue(realPath)
      return list()
    },

    getReport: async (uploadId) => {
      const cached = await repository.findSummary(uploadId)
      if (cached) return cached
      const upload = await repository.findUploadById(uploadId)
      if (!upload) throw new CombatLogError('This report is not in your upload history.')
      const summary = toEncounterSummary(await client.getJson(upload.id), upload)
      await repository.saveSummary(summary)
      return summary
    },

    setSettings: async (patch) => {
      // Spread only the keys that were sent, so `{ anonymous: undefined }` cannot reset a setting.
      const defined = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined))
      const before = await settings.find()
      await settings.update((current) => ({ ...current, ...defined }))
      if (patch.autoUpload === true && !before.autoUpload) autoUploadSince = now()
      return list()
    },

    handleLogReady,

    invalidate: () => {
      scanCache = null
    }
  }
}
