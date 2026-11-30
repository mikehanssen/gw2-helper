import type { WalletOverview } from '@shared/wallet.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { CurrencyDefinition } from '@main/gw2/gw2-schemas.ts'

/** Wallet balances: the API itself caches account endpoints for about this long. */
const DEFAULT_WALLET_TTL_MS = 5 * 60 * 1000
/** Currency definitions only change with game updates. */
const DEFAULT_DEFINITIONS_TTL_MS = 24 * 60 * 60 * 1000

export interface WalletService {
  /** Every named currency with the account's balance (0 when not owned). `force` bypasses the wallet cache. */
  getOverview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<WalletOverview>
  clear: (accountId: string) => void
}

interface WalletServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  walletTtlMs?: number
  definitionsTtlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  expiresAt: number
}

export function createWalletService({
  gw2Client,
  getApiKey,
  walletTtlMs = DEFAULT_WALLET_TTL_MS,
  definitionsTtlMs = DEFAULT_DEFINITIONS_TTL_MS,
  now = () => new Date()
}: Readonly<WalletServiceDeps>): WalletService {
  let definitions: Cached<CurrencyDefinition[]> | null = null
  const overviews = new Map<string, Cached<WalletOverview>>()

  async function getDefinitions(): Promise<CurrencyDefinition[]> {
    if (definitions && definitions.expiresAt > now().getTime()) return definitions.value
    const value = await gw2Client.getCurrencies()
    definitions = { value, expiresAt: now().getTime() + definitionsTtlMs }
    return value
  }

  async function build(accountId: string): Promise<WalletOverview> {
    const [currencyDefinitions, wallet] = await Promise.all([
      getDefinitions(),
      getApiKey(accountId).then((apiKey) => gw2Client.getWallet(apiKey))
    ])
    const balances = new Map(wallet.map((entry) => [entry.id, entry.value]))
    return {
      fetchedAt: now().toISOString(),
      currencies: currencyDefinitions
        // The API lists a few placeholder currencies without a name; they can't be shown meaningfully.
        .filter((currency) => currency.name.trim() !== '')
        .map((currency) => ({
          id: currency.id,
          name: currency.name,
          description: currency.description,
          icon: currency.icon,
          order: currency.order,
          amount: Math.max(0, balances.get(currency.id) ?? 0)
        }))
    }
  }

  return {
    getOverview: async (accountId, options = {}) => {
      const cached = overviews.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.value
      const value = await build(accountId)
      overviews.set(accountId, { value, expiresAt: now().getTime() + walletTtlMs })
      return value
    },
    clear: (accountId) => {
      overviews.delete(accountId)
    }
  }
}
