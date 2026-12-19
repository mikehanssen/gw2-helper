import { EMPTY_WALLET_SESSION_STATE, walletSessionStateSchema } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'

export type WalletSessionUpdater = (current: WalletSessionState) => WalletSessionState

export interface WalletSessionRepository {
  /** Returns no sessions for accounts that have never started one. */
  findByAccountId: (accountId: string) => Promise<WalletSessionState>
  update: (accountId: string, updater: WalletSessionUpdater) => Promise<WalletSessionState>
  delete: (accountId: string) => Promise<void>
}

export function createFileWalletSessionRepository(filePath: string): WalletSessionRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: walletSessionStateSchema,
    defaultValue: EMPTY_WALLET_SESSION_STATE,
    label: 'Wallet session store'
  })
}
