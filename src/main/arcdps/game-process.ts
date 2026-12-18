import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { GW2_EXECUTABLE } from '@main/arcdps/gw2-locator.ts'
import { logger } from '@main/logger.ts'

const PROBE_TIMEOUT_MS = 5_000

export type ExecFileFn = (file: string, args: readonly string[]) => Promise<{ stdout: string }>

const execFileAsync: ExecFileFn = async (file, args) => {
  const { stdout } = await promisify(execFile)(file, [...args], { timeout: PROBE_TIMEOUT_MS, windowsHide: true })
  return { stdout: String(stdout) }
}

/** pgrep exits with 1 when nothing matched; that is an answer, not a failure. */
function isNoMatchExit(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 1
}

/** Whether Gw2-64.exe is running; under Wine the Windows process shows up as a regular one. */
export function createGameProcessProbe(
  platform: NodeJS.Platform,
  run: ExecFileFn = execFileAsync
): () => Promise<boolean> {
  return async () => {
    try {
      if (platform === 'win32') {
        const { stdout } = await run('tasklist', ['/FI', `IMAGENAME eq ${GW2_EXECUTABLE}`, '/NH'])
        return stdout.toLowerCase().includes(GW2_EXECUTABLE.toLowerCase())
      }
      await run('pgrep', ['-if', GW2_EXECUTABLE])
      return true
    } catch (error) {
      if (!isNoMatchExit(error)) logger.warn('Could not check whether Guild Wars 2 is running', error)
      return false
    }
  }
}
