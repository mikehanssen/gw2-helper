import { describe, expect, it, vi } from 'vitest'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import { buildActiveSession } from '@shared/session-test-fixtures.ts'
import { createSessionCheckpointScheduler } from '@main/wallet/session-checkpoint-scheduler.ts'

function createScheduler(activeAccounts: readonly string[]) {
  const walletSessionService = {
    get: vi.fn(async (accountId: string) =>
      activeAccounts.includes(accountId) ? { active: buildActiveSession(), history: [] } : EMPTY_WALLET_SESSION_STATE
    ),
    checkpoint: vi.fn(async () => EMPTY_WALLET_SESSION_STATE)
  }
  const setInterval = vi.fn(() => 1 as unknown as ReturnType<typeof globalThis.setInterval>)
  const clearInterval = vi.fn()
  const scheduler = createSessionCheckpointScheduler({
    listAccountIds: async () => ['a', 'b', 'c'],
    walletSessionService,
    intervalMs: 1_000,
    setInterval,
    clearInterval
  })
  return { scheduler, walletSessionService, setInterval, clearInterval }
}

describe('createSessionCheckpointScheduler', () => {
  it('test_tick_someSessionsRunning_snapshotsOnlyThose', async () => {
    const { scheduler, walletSessionService } = createScheduler(['a', 'c'])

    await scheduler.tick()

    expect(walletSessionService.checkpoint.mock.calls).toEqual([['a'], ['c']])
  })

  it('test_tick_oneAccountFails_continuesWithTheRest', async () => {
    const { scheduler, walletSessionService } = createScheduler(['a', 'b'])
    walletSessionService.checkpoint.mockRejectedValueOnce(new Error('API down'))

    await scheduler.tick()

    expect(walletSessionService.checkpoint).toHaveBeenCalledTimes(2)
  })

  it('test_tick_previousRoundRunning_skips', async () => {
    const { scheduler, walletSessionService } = createScheduler(['a'])

    await Promise.all([scheduler.tick(), scheduler.tick()])

    expect(walletSessionService.checkpoint).toHaveBeenCalledTimes(1)
  })

  it('test_startStop_schedulesOnceAndClears', () => {
    const { scheduler, setInterval, clearInterval } = createScheduler([])

    scheduler.start()
    scheduler.start()
    scheduler.stop()

    expect(setInterval).toHaveBeenCalledTimes(1)
    expect(clearInterval).toHaveBeenCalledTimes(1)
  })
})
