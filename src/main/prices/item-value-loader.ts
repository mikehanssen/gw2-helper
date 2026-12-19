import type { ItemValues } from '@shared/loot-value.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { ItemPriceService } from '@main/prices/item-price-service.ts'

export type ItemValueLoader = (itemIds: readonly number[]) => Promise<ItemValues>

interface ItemValueLoaderDeps {
  resolveItemDetails: ItemDetailsResolver
  priceService: Pick<ItemPriceService, 'getPrices'>
}

/** Trading Post prices plus vendor value and flags, so loot can be valued without further lookups. */
export function createItemValueLoader({ resolveItemDetails, priceService }: Readonly<ItemValueLoaderDeps>): ItemValueLoader {
  return async (itemIds) => {
    if (itemIds.length === 0) return {}
    const [details, prices] = await Promise.all([
      resolveItemDetails(itemIds, { requireClassification: true }),
      priceService.getPrices(itemIds)
    ])
    return Object.fromEntries(
      itemIds.map((itemId) => {
        const item = details.get(itemId)
        const price = prices.get(itemId)
        return [
          String(itemId),
          { buy: price?.buy ?? null, sell: price?.sell ?? null, vendorValue: item?.vendorValue ?? null, flags: item?.flags ?? [] }
        ]
      })
    )
  }
}
