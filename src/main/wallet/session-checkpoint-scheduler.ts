import { CHECKPOINT_INTERVAL_MS } from '@shared/session-timeline.ts'
import { logger } from '@main/logger.ts'
import type { WalletSessionService } from '@main/wallet/wallet-session-service.ts'

export interface SessionCheckpointScheduler {
  start: () => void
  stop: () => void
  /** One round over every account; exposed for tests. */
  tick: () => Promise<void>
}

interface SessionCheckpointSchedulerDeps {
  listAccountIds: () => Promise<string[]>
  walletSessionService: Pick<WalletSessionService, 'get' | 'checkpoint'>
  intervalMs?: number
  setInterval?: (callback: () => void, ms: number) => ReturnType<typeof setInterval>
  clearInterval?: (timer: ReturnType<typeof setInterval>) => void
}

/** Snapshots every running play session in the background, so sessions keep their timeline while the app is hidden. */
export function createSessionCheckpointScheduler({
  listAccountIds,
  walletSessionService,
  intervalMs = CHECKPOINT_INTERVAL_MS,
  setInterval: schedule = setInterval,
  clearInterval: unschedule = clearInterval
}: Readonly<SessionCheckpointSchedulerDeps>): SessionCheckpointScheduler {
  let timer: ReturnType<typeof setInterval> | null = null
  let isRunning = false

  async function tick(): Promise<void> {
    // A slow round (the character endpoint takes seconds per account) never overlaps the next one.
    if (isRunning) return
    isRunning = true
    try {
      for (const accountId of await listAccountIds()) {
        try {
          const { active } = await walletSessionService.get(accountId)
          if (active) await walletSessionService.checkpoint(accountId)
        } catch (error) {
          // A missed snapshot only lowers the timeline's resolution; the next one covers the gap.
          logger.warn('Play session snapshot failed', error)
        }
      }
    } finally {
      isRunning = false
    }
  }

  return {
    start: () => {
      if (timer !== null) return
      timer = schedule(() => void tick(), intervalMs)
    },
    stop: () => {
      if (timer !== null) unschedule(timer)
      timer = null
    },
    tick
  }
}
