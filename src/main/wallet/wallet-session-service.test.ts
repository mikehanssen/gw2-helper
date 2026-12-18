import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WalletCurrency } from '@shared/wallet.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'
import { createWalletSessionService } from '@main/wallet/wallet-session-service.ts'

const ACCOUNT_ID = 'account-1'
const START = new Date('2026-12-18T10:00:00.000Z')
const END = new Date('2026-12-18T11:30:00.000Z')

function coin(amount: number): WalletCurrency {
  return { id: 1, name: 'Coin', description: '', icon: 'coin.png', order: 0, amount }
}

describe('createWalletSessionService', () => {
  let stored: WalletSessionState
  let repository: WalletSessionRepository
  let balance: number
  const getOverview = vi.fn()

  beforeEach(() => {
    stored = EMPTY_WALLET_SESSION_STATE
    balance = 1_000
    getOverview.mockReset()
    getOverview.mockImplementation(async () => ({ fetchedAt: START.toISOString(), currencies: [coin(balance)] }))
    repository = {
      findByAccountId: vi.fn(async () => stored),
      update: vi.fn(async (_accountId, updater) => {
        stored = updater(stored)
        return stored
      }),
      delete: vi.fn(async () => undefined)
    }
  })

  function createService(now: Date) {
    return createWalletSessionService({
      walletService: { getOverview },
      repository,
      now: () => now,
      createId: () => 'session-1'
    })
  }

  it('test_start_noSession_snapshotsFreshWallet', async () => {
    const state = await createService(START).start(ACCOUNT_ID)

    expect(getOverview).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
    expect(state.active).toEqual({ id: 'session-1', startedAt: START.toISOString(), startBalances: { '1': 1_000 } })
  })

  it('test_start_sessionRunning_keepsExistingSnapshot', async () => {
    await createService(START).start(ACCOUNT_ID)
    balance = 5_000

    const state = await createService(END).start(ACCOUNT_ID)

    expect(state.active?.startBalances).toEqual({ '1': 1_000 })
    expect(getOverview).toHaveBeenCalledTimes(1)
  })

  it('test_stop_sessionRunning_storesChanges', async () => {
    await createService(START).start(ACCOUNT_ID)
    balance = 1_250

    const state = await createService(END).stop(ACCOUNT_ID)

    expect(state.active).toBeNull()
    expect(state.history).toEqual([
      {
        id: 'session-1',
        startedAt: START.toISOString(),
        endedAt: END.toISOString(),
        changes: [{ id: 1, name: 'Coin', icon: 'coin.png', before: 1_000, after: 1_250 }]
      }
    ])
  })

  it('test_stop_noSession_throwsWithoutFetching', async () => {
    await expect(createService(END).stop(ACCOUNT_ID)).rejects.toThrow('No wallet session is running.')
    expect(getOverview).not.toHaveBeenCalled()
  })

  it('test_discard_sessionRunning_clearsWithoutStoring', async () => {
    await createService(START).start(ACCOUNT_ID)

    await expect(createService(END).discard(ACCOUNT_ID)).resolves.toEqual(EMPTY_WALLET_SESSION_STATE)
  })

  it('test_remove_storedSession_dropsOnlyThatSession', async () => {
    const session = { id: 'keep', startedAt: START.toISOString(), endedAt: END.toISOString(), changes: [] }
    stored = { active: null, history: [{ ...session, id: 'drop' }, session] }

    const state = await createService(END).remove(ACCOUNT_ID, 'drop')

    expect(state.history).toEqual([session])
  })
})
