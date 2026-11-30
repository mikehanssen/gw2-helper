import { ETA_PRICED_ITEM_IDS } from '@shared/legendary/eta/catalog.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'

/** Trading Post prices move slowly enough for a ~15 minute cache. */
const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000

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
  let cached: { prices: Record<string, number>; expiresAt: number } | null = null

  return {
    getPrices: async () => {
      if (cached && cached.expiresAt > now().getTime()) return cached.prices
      const quotes = await gw2Client.getPrices(itemIds)
      const prices = Object.fromEntries(quotes.map((quote) => [String(quote.id), quote.sells.unit_price]))
      cached = { prices, expiresAt: now().getTime() + cacheTtlMs }
      return prices
    }
  }
}
