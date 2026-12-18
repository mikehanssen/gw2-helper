import { randomUUID } from 'node:crypto'
import { completeSession, toBalances } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'

export interface WalletSessionService {
  get: (accountId: string) => Promise<WalletSessionState>
  /** Snapshots the wallet; does nothing when a session is already running. */
  start: (accountId: string) => Promise<WalletSessionState>
  /** Snapshots the wallet again and stores the difference as a completed session. */
  stop: (accountId: string) => Promise<WalletSessionState>
  /** Ends the running session without storing it. */
  discard: (accountId: string) => Promise<WalletSessionState>
  remove: (accountId: string, sessionId: string) => Promise<WalletSessionState>
}

interface WalletSessionServiceDeps {
  walletService: Pick<WalletService, 'getOverview'>
  repository: WalletSessionRepository
  now?: () => Date
  createId?: () => string
}

export function createWalletSessionService({
  walletService,
  repository,
  now = () => new Date(),
  createId = randomUUID
}: Readonly<WalletSessionServiceDeps>): WalletSessionService {
  async function freshCurrencies(accountId: string) {
    return (await walletService.getOverview(accountId, { force: true })).currencies
  }

  return {
    get: (accountId) => repository.findByAccountId(accountId),

    start: async (accountId) => {
      const current = await repository.findByAccountId(accountId)
      if (current.active) return current
      const startBalances = toBalances(await freshCurrencies(accountId))
      const startedAt = now().toISOString()
      // Re-checked inside the update so a concurrent start keeps the first snapshot.
      return repository.update(accountId, (state) =>
        state.active ? state : { ...state, active: { id: createId(), startedAt, startBalances } }
      )
    },

    stop: async (accountId) => {
      const current = await repository.findByAccountId(accountId)
      if (!current.active) throw new Error('No wallet session is running.')
      const currencies = await freshCurrencies(accountId)
      const endedAt = now().toISOString()
      return repository.update(accountId, (state) => completeSession(state, currencies, endedAt))
    },

    discard: (accountId) => repository.update(accountId, (state) => ({ ...state, active: null })),

    remove: (accountId, sessionId) =>
      repository.update(accountId, (state) => ({
        ...state,
        history: state.history.filter((session) => session.id !== sessionId)
      }))
  }
}
