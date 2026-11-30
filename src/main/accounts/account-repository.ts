import { z } from 'zod'
import { accountSummarySchema } from '@shared/account.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

export const storedAccountSchema = accountSummarySchema.extend({
  /** API key encrypted with the OS keychain (Electron safeStorage), base64 encoded. */
  encryptedApiKey: z.string().min(1)
})

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.array(storedAccountSchema)
})

export type StoredAccount = z.infer<typeof storedAccountSchema>
type StoreFile = z.infer<typeof storeFileSchema>

export class AccountNotFoundError extends Error {
  constructor(id: string) {
    super(`Account ${id} does not exist.`)
    this.name = 'AccountNotFoundError'
  }
}
export type AccountUpdater = (current: StoredAccount) => StoredAccount
export type AccountUpserter = (current: StoredAccount | null) => StoredAccount

export interface AccountRepository {
  findAll: () => Promise<StoredAccount[]>
  findById: (id: string) => Promise<StoredAccount | null>
  create: (account: StoredAccount) => Promise<StoredAccount>
  /** Applies `updater` to the latest stored record atomically, so concurrent writers never clobber each other. */
  update: (id: string, updater: AccountUpdater) => Promise<StoredAccount>
  /** Atomic create-or-update keyed on `id`. */
  upsert: (id: string, upserter: AccountUpserter) => Promise<StoredAccount>
  delete: (id: string) => Promise<boolean>
}

/** JSON-file backed repository. All operations are serialized and written atomically. */
export function createFileAccountRepository(filePath: string): AccountRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: [] },
    label: 'Account store'
  })

  function exclusive<R>(
    task: (accounts: readonly StoredAccount[], persist: (next: readonly StoredAccount[]) => Promise<void>) => Promise<R>
  ): Promise<R> {
    return store.exclusive((file, save) =>
      task(file.accounts, (next) => save({ version: STORE_VERSION, accounts: [...next] }))
    )
  }

  async function replace(
    accounts: readonly StoredAccount[],
    account: StoredAccount,
    persist: (next: readonly StoredAccount[]) => Promise<void>
  ): Promise<StoredAccount> {
    await persist(accounts.map((existing) => (existing.id === account.id ? account : existing)))
    return account
  }

  function assertSameId(id: string, account: StoredAccount): void {
    if (account.id !== id) throw new Error(`Updater changed account id ${id} to ${account.id}.`)
  }

  return {
    findAll: () => exclusive(async (accounts) => [...accounts]),

    findById: (id) => exclusive(async (accounts) => accounts.find((account) => account.id === id) ?? null),

    create: (account) =>
      exclusive(async (accounts, persist) => {
        if (accounts.some((existing) => existing.id === account.id)) {
          throw new Error(`Account ${account.id} already exists.`)
        }
        await persist([...accounts, account])
        return account
      }),

    update: (id, updater) =>
      exclusive(async (accounts, persist) => {
        const current = accounts.find((existing) => existing.id === id)
        if (!current) throw new AccountNotFoundError(id)
        const updated = updater(current)
        assertSameId(id, updated)
        return replace(accounts, updated, persist)
      }),

    upsert: (id, upserter) =>
      exclusive(async (accounts, persist) => {
        const current = accounts.find((existing) => existing.id === id) ?? null
        const next = upserter(current)
        assertSameId(id, next)
        if (current) return replace(accounts, next, persist)
        await persist([...accounts, next])
        return next
      }),

    delete: (id) =>
      exclusive(async (accounts, persist) => {
        const remaining = accounts.filter((account) => account.id !== id)
        if (remaining.length === accounts.length) return false
        await persist(remaining)
        return true
      })
  }
}
