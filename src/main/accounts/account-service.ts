import type { AccountSummary } from '@shared/account.ts'
import type { AccountRepository, StoredAccount } from '@main/accounts/account-repository.ts'
import type { SecretCipher } from '@main/accounts/secret-cipher.ts'
import { apiKeySchema, findMissingPermissions } from '@main/gw2/api-key.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'

export const ACCOUNT_NOT_FOUND_MESSAGE = 'Account not found.'

export class AccountError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AccountError'
  }
}

export interface AccountService {
  list: () => Promise<AccountSummary[]>
  add: (apiKey: string) => Promise<AccountSummary>
  remove: (accountId: string) => Promise<void>
  login: (accountId: string) => Promise<AccountSummary>
  /** Main-process only: never expose this through IPC or the preload API. */
  getApiKey: (accountId: string) => Promise<string>
}

interface AccountServiceDeps {
  repository: AccountRepository
  gw2Client: Gw2Client
  cipher: SecretCipher
  /** Lets other features drop per-account data when an account is removed. */
  onRemoved?: (accountId: string) => Promise<void>
  now?: () => Date
}

function toSummary({ encryptedApiKey: _omitted, ...summary }: StoredAccount): AccountSummary {
  return summary
}

function assertFullAccess(permissions: readonly string[]): void {
  const missing = findMissingPermissions(permissions)
  if (missing.length > 0) {
    throw new AccountError(`This API key is not full access. Missing permissions: ${missing.join(', ')}.`)
  }
}

export function createAccountService({
  repository,
  gw2Client,
  cipher,
  onRemoved = async () => undefined,
  now = () => new Date()
}: Readonly<AccountServiceDeps>): AccountService {
  async function getStored(accountId: string): Promise<StoredAccount> {
    const stored = await repository.findById(accountId)
    if (!stored) throw new AccountError(ACCOUNT_NOT_FOUND_MESSAGE)
    return stored
  }

  return {
    list: async () => (await repository.findAll()).map(toSummary),

    add: async (rawApiKey) => {
      const parsedKey = apiKeySchema.safeParse(rawApiKey)
      if (!parsedKey.success) {
        throw new AccountError(parsedKey.error.issues[0]?.message ?? 'Invalid API key.')
      }
      const apiKey = parsedKey.data

      const tokenInfo = await gw2Client.getTokenInfo(apiKey)
      assertFullAccess(tokenInfo.permissions)
      const account = await gw2Client.getAccount(apiKey)

      const encryptedApiKey = cipher.encrypt(apiKey)
      const timestamp = now().toISOString()

      // Re-adding an account rotates its key instead of creating a duplicate.
      const saved = await repository.upsert(account.id, (existing) => ({
        id: account.id,
        name: account.name,
        world: account.world,
        access: account.access,
        created: account.created,
        tokenName: tokenInfo.name,
        permissions: tokenInfo.permissions,
        addedAt: existing?.addedAt ?? timestamp,
        lastUsedAt: existing?.lastUsedAt ?? null,
        encryptedApiKey
      }))
      return toSummary(saved)
    },

    remove: async (accountId) => {
      const deleted = await repository.delete(accountId)
      if (!deleted) throw new AccountError(ACCOUNT_NOT_FOUND_MESSAGE)
      await onRemoved(accountId)
    },

    login: async (accountId) => {
      const stored = await getStored(accountId)
      const apiKey = cipher.decrypt(stored.encryptedApiKey)

      // Keys can be revoked or edited on account.arena.net at any time, so re-verify on every login.
      // Both requests run at once: login gates the whole UI, and /account needs only the `account` scope every key has.
      const [tokenInfo, account] = await Promise.all([gw2Client.getTokenInfo(apiKey), gw2Client.getAccount(apiKey)])
      assertFullAccess(tokenInfo.permissions)

      const lastUsedAt = now().toISOString()
      // Merge into the latest record. If the key was rotated while the requests were in flight,
      // the fetched token metadata is stale, so only the timestamp is applied.
      const updated = await repository.update(accountId, (current) =>
        current.encryptedApiKey === stored.encryptedApiKey
          ? {
              ...current,
              name: account.name,
              world: account.world,
              access: account.access,
              tokenName: tokenInfo.name,
              permissions: tokenInfo.permissions,
              lastUsedAt
            }
          : { ...current, lastUsedAt }
      )
      return toSummary(updated)
    },

    getApiKey: async (accountId) => cipher.decrypt((await getStored(accountId)).encryptedApiKey)
  }
}
