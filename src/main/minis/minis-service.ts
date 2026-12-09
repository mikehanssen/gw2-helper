import type { MiniCost, MiniOverview, MiniSource } from '@shared/minis.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { MiniDefinition } from '@main/gw2/gw2-schemas.ts'
import { logger } from '@main/logger.ts'
import type { MiniAcquisitionData } from '@main/minis/mini-acquisitions.ts'
import { buildMiniCosts, costPriceItemIds } from '@main/minis/mini-costs.ts'

/** Unlocked minis: the API itself caches account endpoints for about this long. */
const DEFAULT_UNLOCKS_TTL_MS = 5 * 60 * 1000
/** Mini definitions and the Gem Store list only change with game updates. */
const DEFAULT_CATALOG_TTL_MS = 24 * 60 * 60 * 1000
/** Trading Post prices move slowly enough for a ~15 minute cache. */
const DEFAULT_PRICES_TTL_MS = 15 * 60 * 1000

export interface MinisService {
  /** Every miniature with its unlock state and source. `force` bypasses the unlocks cache. */
  getOverview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<MiniOverview>
  clear: (accountId: string) => void
}

interface MinisServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  /** Item IDs of minis sold for gems; comes from the wiki since the API has no acquisition data. */
  getGemStoreItemIds: () => Promise<ReadonlySet<number>>
  /** Vendor offers and Mystic Forge recipes; also from the wiki. */
  getAcquisitionData: () => Promise<MiniAcquisitionData>
  unlocksTtlMs?: number
  catalogTtlMs?: number
  pricesTtlMs?: number
  now?: () => Date
}

/** Tradable item ID → instant-buy price, or null when tradable but nobody is selling. */
type TradingPostPrices = ReadonlyMap<number, number | null>

function classify(itemId: number | undefined, gemStoreIds: ReadonlySet<number>, prices: TradingPostPrices): MiniSource {
  if (itemId === undefined) return 'earned'
  if (prices.has(itemId)) return 'gold'
  if (gemStoreIds.has(itemId)) return 'gems'
  return 'earned'
}

export function createMinisService({
  gw2Client,
  getApiKey,
  getGemStoreItemIds,
  getAcquisitionData,
  unlocksTtlMs = DEFAULT_UNLOCKS_TTL_MS,
  catalogTtlMs = DEFAULT_CATALOG_TTL_MS,
  pricesTtlMs = DEFAULT_PRICES_TTL_MS,
  now = () => new Date()
}: Readonly<MinisServiceDeps>): MinisService {
  const definitions = createTtlCache<'all', MiniDefinition[]>({ ttlMs: catalogTtlMs, now })
  const gemStore = createTtlCache<'all', ReadonlySet<number>>({ ttlMs: catalogTtlMs, now })
  const acquisitions = createTtlCache<'all', MiniAcquisitionData>({ ttlMs: catalogTtlMs, now })
  const prices = createTtlCache<'minis' | 'costs', TradingPostPrices>({ ttlMs: pricesTtlMs, now })
  const overviews = createTtlCache<string, MiniOverview>({ ttlMs: unlocksTtlMs, now })

  function getDefinitions(): Promise<MiniDefinition[]> {
    return definitions.getOrLoad('all', () => gw2Client.getMiniDefinitions())
  }

  /** The wiki is a secondary source: when it fails the page still loads, and the next load retries. */
  async function loadFromWikiOrNull<T>(subject: string, load: () => Promise<T>): Promise<T | null> {
    try {
      return await load()
    } catch (error) {
      logger.warn(`Could not load ${subject} from the wiki: ${error instanceof Error ? error.message : 'unknown error'}`)
      return null
    }
  }

  function getPrices(key: 'minis' | 'costs', itemIds: readonly number[]): Promise<TradingPostPrices> {
    return prices.getOrLoad(key, async () => {
      const quotes = await gw2Client.getPrices(itemIds)
      // unit_price is 0 when there are no sell listings.
      return new Map(quotes.map((quote) => [quote.id, quote.sells.unit_price > 0 ? quote.sells.unit_price : null]))
    })
  }

  async function getCostsOrEmpty(data: MiniAcquisitionData | null): Promise<ReadonlyMap<number, MiniCost[]>> {
    if (data === null) return new Map()
    return buildMiniCosts(data, await getPrices('costs', costPriceItemIds(data)))
  }

  async function build(accountId: string): Promise<MiniOverview> {
    const [miniDefinitions, unlockedIds, gemStoreIds, acquisitionData] = await Promise.all([
      getDefinitions(),
      getApiKey(accountId).then((apiKey) => gw2Client.getAccountMinis(apiKey)),
      loadFromWikiOrNull('Gem Store miniatures', () => gemStore.getOrLoad('all', getGemStoreItemIds)),
      loadFromWikiOrNull('miniature costs', () => acquisitions.getOrLoad('all', getAcquisitionData))
    ])
    const itemIds = miniDefinitions.flatMap((mini) => (mini.item_id === undefined ? [] : [mini.item_id]))
    const [tradingPost, costs] = await Promise.all([getPrices('minis', itemIds), getCostsOrEmpty(acquisitionData)])
    const unlocked = new Set(unlockedIds)
    return {
      fetchedAt: now().toISOString(),
      hasGemStoreData: gemStoreIds !== null,
      hasCostData: acquisitionData !== null,
      minis: miniDefinitions.map((mini) => ({
        id: mini.id,
        name: mini.name,
        icon: mini.icon,
        order: mini.order,
        isUnlocked: unlocked.has(mini.id),
        source: classify(mini.item_id, gemStoreIds ?? new Set(), tradingPost),
        price: mini.item_id === undefined ? null : (tradingPost.get(mini.item_id) ?? null),
        costs: mini.item_id === undefined ? [] : (costs.get(mini.item_id) ?? [])
      }))
    }
  }

  return {
    getOverview: (accountId, options) => overviews.getOrLoad(accountId, () => build(accountId), options),
    clear: (accountId) => {
      overviews.delete(accountId)
    }
  }
}
