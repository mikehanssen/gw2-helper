import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'

export type ItemDetailsResolver = (itemIds: readonly number[]) => Promise<Map<number, CachedItemDetails>>

/** Serves item names and icons from the disk cache and only asks the API for IDs it has never seen. */
export function createItemDetailsResolver(gw2Client: Gw2Client, itemDetails: ItemDetailsRepository): ItemDetailsResolver {
  return async (itemIds) => {
    const known = await itemDetails.findMany(itemIds)
    const missing = itemIds.filter((id) => !known.has(id))
    if (missing.length === 0) return known

    const fetched = new Map(
      (await gw2Client.getItems(missing)).map((item) => [
        item.id,
        { name: item.name, icon: item.icon ?? null, rarity: item.rarity ?? null }
      ])
    )
    await itemDetails.saveMany(fetched)
    return new Map([...known, ...fetched])
  }
}
