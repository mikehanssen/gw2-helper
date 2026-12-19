import { z } from 'zod'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'
import type { JsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

export interface AccountValueRepository<V> {
  /** Returns `defaultValue` for accounts that have never been saved. */
  findByAccountId: (accountId: string) => Promise<V>
  update: (accountId: string, updater: (current: V) => V) => Promise<V>
  delete: (accountId: string) => Promise<void>
}

interface AccountValueRepositoryOptions<V> {
  filePath: string
  /** Validates values written by `update`. */
  schema: z.ZodType<V>
  /** Validates values read from disk, when that needs to be more lenient than `schema` (e.g. migrations). */
  storedSchema?: z.ZodType<V, unknown>
  defaultValue: V
  /** Human-readable name used in log messages. */
  label: string
}

/** Removes an account's entry from a `{ accounts }` store; a no-op when the account has none. */
export function deleteAccountEntry<F extends { accounts: Record<string, unknown> }>(
  store: JsonFileStore<F>,
  accountId: string
): Promise<void> {
  return store.exclusive(async (file, save) => {
    if (!(accountId in file.accounts)) return
    const { [accountId]: _removed, ...remaining } = file.accounts
    await save({ ...file, accounts: remaining })
  })
}

/** A version-1 `{ accounts: { [accountId]: V } }` JSON file holding one value per account. */
export function createFileAccountValueRepository<V>({
  filePath,
  schema,
  storedSchema = schema,
  defaultValue,
  label
}: Readonly<AccountValueRepositoryOptions<V>>): AccountValueRepository<V> {
  const storeFileSchema = z.object({
    version: z.literal(STORE_VERSION),
    accounts: z.record(z.string(), storedSchema)
  })
  type StoreFile = z.infer<typeof storeFileSchema>

  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label
  })

  return {
    findByAccountId: (accountId) => store.exclusive(async (file) => file.accounts[accountId] ?? defaultValue),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = schema.parse(updater(file.accounts[accountId] ?? defaultValue))
        await save({ ...file, accounts: { ...file.accounts, [accountId]: next } })
        return next
      }),

    delete: (accountId) => deleteAccountEntry(store, accountId)
  }
}
