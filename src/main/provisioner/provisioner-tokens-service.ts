import { PROVISIONER_ITEM_IDS, PROVISIONER_MERCHANTS, cheapestProvisionerTokens } from '@shared/provisioner-tokens.ts'
import type { ProvisionerItem, ProvisionerTokens } from '@shared/provisioner-tokens.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'

/** Trading Post prices move slowly enough for a ~15 minute cache. */
const DEFAULT_PRICE_TTL_MS = 15 * 60 * 1000

export interface ProvisionerTokensService {
  /** Each weekly provisioner tab's cheapest token by instant-buy price. `force` bypasses the price cache. */
  getTokens: (options?: Readonly<{ force?: boolean }>) => Promise<ProvisionerTokens>
}

interface ProvisionerTokensServiceDeps {
  gw2Client: Gw2Client
  priceTtlMs?: number
  now?: () => Date
}

export function createProvisionerTokensService({
  gw2Client,
  priceTtlMs = DEFAULT_PRICE_TTL_MS,
  now = () => new Date()
}: Readonly<ProvisionerTokensServiceDeps>): ProvisionerTokensService {
  // Names and icons don't change, so they are loaded once per run.
  const itemCache = createTtlCache<'all', ReadonlyMap<number, ProvisionerItem>>({ ttlMs: Infinity, now })
  const tokenCache = createTtlCache<'all', ProvisionerTokens>({ ttlMs: priceTtlMs, now })

  function getItems(): Promise<ReadonlyMap<number, ProvisionerItem>> {
    return itemCache.getOrLoad('all', async () => {
      const items = await gw2Client.getItems(PROVISIONER_ITEM_IDS)
      return new Map(items.map((item) => [item.id, { name: item.name, icon: item.icon ?? null, rarity: item.rarity ?? null }]))
    })
  }

  async function build(): Promise<ProvisionerTokens> {
    const [quotes, items] = await Promise.all([gw2Client.getPrices(PROVISIONER_ITEM_IDS), getItems()])
    const prices = new Map(quotes.map((quote) => [quote.id, quote.sells.unit_price]))
    return { fetchedAt: now().toISOString(), merchants: cheapestProvisionerTokens(PROVISIONER_MERCHANTS, prices, items) }
  }

  return {
    getTokens: (options) => tokenCache.getOrLoad('all', build, options)
  }
}
