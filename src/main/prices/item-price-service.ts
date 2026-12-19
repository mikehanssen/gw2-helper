import type { ItemPriceQuote } from '@shared/inventory-cleanup.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { TRADING_POST_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_CACHE_TTL_MS = TRADING_POST_TTL_MS

export interface ItemPriceService {
  /** Buy-order and sell-listing prices in copper per item ID; untradable items are absent. */
  getPrices: (itemIds: readonly number[]) => Promise<Map<number, ItemPriceQuote>>
}

interface ItemPriceServiceDeps {
  gw2Client: Gw2Client
  cacheTtlMs?: number
  now?: () => Date
}

interface CachedQuote {
  /** Null when the Trading Post has no listing for the item (untradable). */
  quote: ItemPriceQuote | null
  expiresAt: number
}

/** Prices for arbitrary item IDs, cached per item so overlapping requests only fetch what is stale. */
export function createItemPriceService({
  gw2Client,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  now = () => new Date()
}: Readonly<ItemPriceServiceDeps>): ItemPriceService {
  const cache = new Map<number, CachedQuote>()

  return {
    getPrices: async (itemIds) => {
      const currentTime = now().getTime()
      const uniqueIds = [...new Set(itemIds)]
      const stale = uniqueIds.filter((id) => (cache.get(id)?.expiresAt ?? 0) <= currentTime)

      if (stale.length > 0) {
        const fetched = new Map(
          (await gw2Client.getPrices(stale)).map((price) => [
            price.id,
            { buy: price.buys.unit_price, sell: price.sells.unit_price }
          ])
        )
        const expiresAt = currentTime + cacheTtlMs
        for (const id of stale) cache.set(id, { quote: fetched.get(id) ?? null, expiresAt })
      }

      const prices = new Map<number, ItemPriceQuote>()
      for (const id of uniqueIds) {
        const quote = cache.get(id)?.quote
        if (quote) prices.set(id, quote)
      }
      return prices
    }
  }
}
