import { watch } from 'node:fs'
import type { FSWatcher } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { isCombatLogFile } from '@shared/combat-logs.ts'
import { logger } from '@main/logger.ts'

/**
 * arcdps writes and compresses the log at encounter end. A file counts as done once its size has stayed
 * the same for several checks in a row, so a short disk stall does not upload half a log.
 */
const SETTLE_INTERVAL_MS = 2_000
const STABLE_CHECKS_REQUIRED = 3
const MAX_SETTLE_CHECKS = 60
/** arcdps creates the log folder on the first log; until then, look again now and then. */
const RETRY_WATCH_MS = 30_000

export interface LogWatcher {
  /** Starts watching `dir`, replacing any previous folder; null stops watching. */
  setDir: (dir: string | null) => void
  stop: () => void
}

interface LogWatcherDeps {
  /** A combat log finished writing. */
  onLogReady: (path: string) => void
  /** Anything in the folder changed (new, removed or renamed files). */
  onChange: () => void
}

export function createLogWatcher({ onLogReady, onChange }: Readonly<LogWatcherDeps>): LogWatcher {
  let watcher: FSWatcher | null = null
  let currentDir: string | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  /** Bumped on every (re)start or stop; callbacks from an older generation do nothing. */
  let generation = 0
  const settling = new Map<string, ReturnType<typeof setTimeout>>()

  function settle(path: string, lastSize: number, stableChecks: number, checksLeft: number, owner: number): void {
    const timer = setTimeout(() => {
      stat(path)
        .then((info) => {
          // A newer event for this file (or a stop/restart) has taken over.
          if (owner !== generation || settling.get(path) !== timer) return
          const stable = info.size > 0 && info.size === lastSize ? stableChecks + 1 : 0
          if (stable >= STABLE_CHECKS_REQUIRED) {
            settling.delete(path)
            onLogReady(path)
          } else if (checksLeft > 0) {
            settle(path, info.size, stable, checksLeft - 1, owner)
          } else {
            settling.delete(path)
          }
        })
        .catch(() => {
          // Removed or renamed; the change event already refreshed the list.
          if (settling.get(path) === timer) settling.delete(path)
        })
    }, SETTLE_INTERVAL_MS)
    settling.set(path, timer)
  }

  function stop(): void {
    generation += 1
    watcher?.close()
    watcher = null
    currentDir = null
    if (retryTimer !== null) clearTimeout(retryTimer)
    retryTimer = null
    for (const timer of settling.values()) clearTimeout(timer)
    settling.clear()
  }

  function start(dir: string): void {
    stop()
    const owner = generation
    currentDir = dir
    try {
      watcher = watch(dir, { recursive: true }, (_event, fileName) => {
        if (owner !== generation) return
        onChange()
        if (!fileName || !isCombatLogFile(fileName)) return
        const path = join(dir, fileName)
        const existing = settling.get(path)
        if (existing) clearTimeout(existing)
        settle(path, -1, 0, MAX_SETTLE_CHECKS, owner)
      })
      watcher.on('error', (error) => {
        if (owner !== generation) return
        logger.warn('Combat log watcher stopped; retrying', error)
        scheduleRetry(dir, owner)
      })
    } catch {
      // Usually the folder does not exist yet.
      scheduleRetry(dir, owner)
    }
  }

  function scheduleRetry(dir: string, owner: number): void {
    watcher?.close()
    watcher = null
    retryTimer = setTimeout(() => {
      if (owner === generation) start(dir)
    }, RETRY_WATCH_MS)
  }

  return {
    setDir: (dir) => {
      if (dir === currentDir) return
      if (dir === null) stop()
      else start(dir)
    },
    stop
  }
}
