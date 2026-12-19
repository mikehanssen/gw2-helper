import { ETA_PRICED_ITEM_IDS } from '@shared/legendary/eta/catalog.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { TRADING_POST_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_CACHE_TTL_MS = TRADING_POST_TTL_MS

export interface PriceService {
  /** Instant-buy price in copper per item ID; untradable items are absent. */
  getPrices: () => Promise<Record<string, number>>
}

interface PriceServiceDeps {
  gw2Client: Gw2Client
  itemIds?: readonly number[]
  cacheTtlMs?: number
  now?: () => Date
}

export function createPriceService({
  gw2Client,
  itemIds = ETA_PRICED_ITEM_IDS,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  now = () => new Date()
}: Readonly<PriceServiceDeps>): PriceService {
  const cache = createTtlCache<'all', Record<string, number>>({ ttlMs: cacheTtlMs, now })

  return {
    getPrices: () =>
      cache.getOrLoad('all', async () => {
        const quotes = await gw2Client.getPrices(itemIds)
        return Object.fromEntries(quotes.map((quote) => [String(quote.id), quote.sells.unit_price]))
      })
  }
}
