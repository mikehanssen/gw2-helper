import type { ItemRef } from '@shared/characters.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'

/** Display fields for an item, with a placeholder name when its details could not be resolved. */
export function toItemRef(itemId: number, details: Readonly<Partial<CachedItemDetails>> | undefined): ItemRef {
  return {
    itemId,
    name: details?.name ?? `Unknown item #${itemId}`,
    icon: details?.icon ?? null,
    rarity: details?.rarity ?? null
  }
}

export interface ItemDetailsResolveOptions {
  /** Refetch cached entries saved before classification fields were stored. */
  requireClassification?: boolean
}

export type ItemDetailsResolver = (
  itemIds: readonly number[],
  options?: Readonly<ItemDetailsResolveOptions>
) => Promise<Map<number, CachedItemDetails>>

function isUsable(details: Readonly<CachedItemDetails> | undefined, requireClassification: boolean): boolean {
  if (!details) return false
  return !requireClassification || details.type !== undefined
}

/** Serves item details from the disk cache and only asks the API for IDs it has never seen (or that lack classification). */
export function createItemDetailsResolver(gw2Client: Gw2Client, itemDetails: ItemDetailsRepository): ItemDetailsResolver {
  return async (itemIds, options = {}) => {
    const requireClassification = options.requireClassification ?? false
    const known = await itemDetails.findMany(itemIds)
    const missing = itemIds.filter((id) => !isUsable(known.get(id), requireClassification))
    if (missing.length === 0) return known

    const fetched = new Map<number, CachedItemDetails>(
      (await gw2Client.getItems(missing)).map((item) => [
        item.id,
        {
          name: item.name,
          icon: item.icon ?? null,
          rarity: item.rarity ?? null,
          type: item.type ?? null,
          flags: item.flags ?? [],
          vendorValue: item.vendor_value ?? null,
          detailsType: item.details?.type ?? null
        }
      ])
    )
    await itemDetails.saveMany(fetched)
    return new Map([...known, ...fetched])
  }
}
