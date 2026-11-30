import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { z } from 'zod'
import { accountSummarySchema } from '@shared/account.ts'
import { logger } from '@main/logger.ts'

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

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

/** Runs async tasks one at a time, in call order. */
function createSerialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve()
  return (task) => {
    const run = tail.then(task, task)
    tail = run.catch(() => undefined)
    return run
  }
}

/**
 * JSON-file backed repository. All operations are serialized, and writes go through a
 * temp file + rename so a crash never truncates the store.
 */
export function createFileAccountRepository(filePath: string): AccountRepository {
  const exclusive = createSerialQueue()
  let cache: readonly StoredAccount[] | null = null

  async function quarantineCorruptStore(error: unknown): Promise<void> {
    const backupPath = `${filePath}.corrupt-${Date.now()}`
    logger.warn(`Account store is unreadable; moved it to ${backupPath} and starting empty`, error)
    await rename(filePath, backupPath)
  }

  async function load(): Promise<readonly StoredAccount[]> {
    if (cache) return cache
    let raw: string
    try {
      raw = await readFile(filePath, 'utf8')
    } catch (error) {
      if (!isMissingFileError(error)) throw error
      cache = []
      return cache
    }

    try {
      cache = storeFileSchema.parse(JSON.parse(raw)).accounts
    } catch (error) {
      await quarantineCorruptStore(error)
      cache = []
    }
    return cache
  }

  async function persist(accounts: readonly StoredAccount[]): Promise<void> {
    const tempPath = `${filePath}.${randomUUID()}.tmp`
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(tempPath, JSON.stringify({ version: STORE_VERSION, accounts }, null, 2), {
      encoding: 'utf8',
      mode: 0o600
    })
    await rename(tempPath, filePath)
    cache = accounts
  }

  async function replace(accounts: readonly StoredAccount[], account: StoredAccount): Promise<StoredAccount> {
    await persist(accounts.map((existing) => (existing.id === account.id ? account : existing)))
    return account
  }

  function assertSameId(id: string, account: StoredAccount): void {
    if (account.id !== id) throw new Error(`Updater changed account id ${id} to ${account.id}.`)
  }

  return {
    findAll: () => exclusive(async () => [...(await load())]),

    findById: (id) => exclusive(async () => (await load()).find((account) => account.id === id) ?? null),

    create: (account) =>
      exclusive(async () => {
        const accounts = await load()
        if (accounts.some((existing) => existing.id === account.id)) {
          throw new Error(`Account ${account.id} already exists.`)
        }
        await persist([...accounts, account])
        return account
      }),

    update: (id, updater) =>
      exclusive(async () => {
        const accounts = await load()
        const current = accounts.find((existing) => existing.id === id)
        if (!current) throw new AccountNotFoundError(id)
        const updated = updater(current)
        assertSameId(id, updated)
        return replace(accounts, updated)
      }),

    upsert: (id, upserter) =>
      exclusive(async () => {
        const accounts = await load()
        const current = accounts.find((existing) => existing.id === id) ?? null
        const next = upserter(current)
        assertSameId(id, next)
        if (current) return replace(accounts, next)
        await persist([...accounts, next])
        return next
      }),

    delete: (id) =>
      exclusive(async () => {
        const accounts = await load()
        const remaining = accounts.filter((account) => account.id !== id)
        if (remaining.length === accounts.length) return false
        await persist(remaining)
        return true
      })
  }
}
