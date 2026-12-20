import type { Gw2Client } from '@main/gw2/gw2-client.ts'

/**
 * Account data only refreshes server-side every few minutes, so reusing a response for a minute
 * costs little freshness but saves repeat fetches (`/characters?ids=all` alone takes 4-6 s).
 */
export const DEFAULT_ACCOUNT_RESPONSE_TTL_MS = 60_000

interface AccountResponseCacheOptions {
  ttlMs?: number
  now?: () => number
}

/**
 * Wraps a client so the account endpoints several features read share one request per endpoint and key,
 * both for concurrent and back-to-back calls. Entries live in memory only and failures are never cached.
 */
export function withAccountResponseCache(
  client: Gw2Client,
  { ttlMs = DEFAULT_ACCOUNT_RESPONSE_TTL_MS, now = Date.now }: Readonly<AccountResponseCacheOptions> = {}
): Gw2Client {
  const entries = new Map<string, { response: Promise<unknown>; expiresAt: number }>()

  function shared<T>(endpoint: string, apiKey: string, load: () => Promise<T>): Promise<T> {
    const key = `${endpoint}\n${apiKey}`
    const hit = entries.get(key)
    if (hit && hit.expiresAt > now()) return hit.response as Promise<T>
    const response = load().catch((error: unknown) => {
      if (entries.get(key)?.response === response) entries.delete(key)
      throw error
    })
    entries.set(key, { response, expiresAt: now() + ttlMs })
    return response
  }

  // `getTokenInfo` is deliberately not shared, so login always re-verifies the key.
  return {
    ...client,
    getAccount: (apiKey) => shared('account', apiKey, () => client.getAccount(apiKey)),
    getMaterials: (apiKey) => shared('materials', apiKey, () => client.getMaterials(apiKey)),
    getBank: (apiKey) => shared('bank', apiKey, () => client.getBank(apiKey)),
    getSharedInventory: (apiKey) => shared('inventory', apiKey, () => client.getSharedInventory(apiKey)),
    getCharacters: (apiKey) => shared('characters', apiKey, () => client.getCharacters(apiKey)),
    getWallet: (apiKey) => shared('wallet', apiKey, () => client.getWallet(apiKey)),
    getAccountAchievements: (apiKey) => shared('achievements', apiKey, () => client.getAccountAchievements(apiKey)),
    getLegendaryArmory: (apiKey) => shared('legendaryarmory', apiKey, () => client.getLegendaryArmory(apiKey)),
    getAccountRecipes: (apiKey) => shared('recipes', apiKey, () => client.getAccountRecipes(apiKey))
  }
}
