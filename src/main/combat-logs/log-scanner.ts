import { readdir, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { isCombatLogFile } from '@shared/combat-logs.ts'

/** Raiders keep years of logs; the page only lists the most recent ones. */
export const MAX_LISTED_LOGS = 300

export interface ScannedLog {
  path: string
  fileName: string
  bossFolder: string
  sizeBytes: number
  modifiedMs: number
}

export interface ScanResult {
  logs: ScannedLog[]
  isTruncated: boolean
}

function isMissingDirectoryError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR')
}

/** arcdps files logs as `<boss name>/<date-time>.zevtc`, sometimes with an extra account folder. */
function bossFolderOf(logDir: string, path: string): string {
  const [first] = relative(logDir, dirname(path)).split(sep)
  return first ? first : ''
}

/** Combat logs under `logDir`, newest first; a missing folder is just empty. */
export async function scanCombatLogs(logDir: string, limit = MAX_LISTED_LOGS): Promise<ScanResult> {
  let names: string[]
  try {
    names = await readdir(logDir, { recursive: true })
  } catch (error) {
    if (isMissingDirectoryError(error)) return { logs: [], isTruncated: false }
    throw error
  }

  const paths = names.filter((name) => isCombatLogFile(name)).map((name) => join(logDir, name))
  const scanned = await Promise.all(
    paths.map(async (path): Promise<ScannedLog | null> => {
      try {
        const info = await stat(path)
        if (!info.isFile()) return null
        return {
          path,
          fileName: basename(path),
          bossFolder: bossFolderOf(logDir, path),
          sizeBytes: info.size,
          modifiedMs: info.mtimeMs
        }
      } catch {
        // Deleted between readdir and stat.
        return null
      }
    })
  )
  const logs = scanned.filter((log): log is ScannedLog => log !== null).sort((a, b) => b.modifiedMs - a.modifiedMs)
  return { logs: logs.slice(0, limit), isTruncated: logs.length > limit }
}

/** Only files inside `logDir` with a combat log extension may be read or uploaded. */
export function isInsideLogDir(logDir: string, path: string): boolean {
  const relativePath = relative(logDir, path)
  // On Windows, `relative` returns an absolute path for another drive or a UNC share.
  return (
    relativePath !== '' &&
    !isAbsolute(relativePath) &&
    !relativePath.split(sep).includes('..') &&
    isCombatLogFile(path)
  )
}
