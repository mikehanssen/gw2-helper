import { z } from 'zod'
import { EMPTY_WALLET_SESSION_STATE, walletSessionStateSchema } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), walletSessionStateSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type WalletSessionUpdater = (current: WalletSessionState) => WalletSessionState

export interface WalletSessionRepository {
  /** Returns no sessions for accounts that have never started one. */
  findByAccountId: (accountId: string) => Promise<WalletSessionState>
  update: (accountId: string, updater: WalletSessionUpdater) => Promise<WalletSessionState>
  delete: (accountId: string) => Promise<void>
}

export function createFileWalletSessionRepository(filePath: string): WalletSessionRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Wallet session store'
  })

  return {
    findByAccountId: (accountId) =>
      store.exclusive(async (file) => file.accounts[accountId] ?? EMPTY_WALLET_SESSION_STATE),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = walletSessionStateSchema.parse(updater(file.accounts[accountId] ?? EMPTY_WALLET_SESSION_STATE))
        await save({ ...file, accounts: { ...file.accounts, [accountId]: next } })
        return next
      }),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
