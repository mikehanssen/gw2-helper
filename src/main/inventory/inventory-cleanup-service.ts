import { buildCleanupPlan, itemIdsNeedingPrices } from '@shared/inventory-cleanup.ts'
import type { CleanupPlan, ItemClassification } from '@shared/inventory-cleanup.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { CachedItemDetails } from '@main/inventory/item-details-repository.ts'
import type { ItemPriceService } from '@main/prices/item-price-service.ts'

export interface InventoryCleanupService {
  /** Suggestions built on the cached inventory index; `force` rebuilds the index first. */
  getPlan: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<CleanupPlan>
}

interface InventoryCleanupServiceDeps {
  inventoryService: Pick<InventoryService, 'getIndex'>
  resolveItemDetails: ItemDetailsResolver
  priceService: ItemPriceService
}

function toClassification(details: Readonly<CachedItemDetails>): ItemClassification {
  return {
    type: details.type ?? null,
    flags: details.flags ?? [],
    vendorValue: details.vendorValue ?? null,
    detailsType: details.detailsType ?? null
  }
}

export function createInventoryCleanupService({
  inventoryService,
  resolveItemDetails,
  priceService
}: Readonly<InventoryCleanupServiceDeps>): InventoryCleanupService {
  return {
    getPlan: async (accountId, options = {}) => {
      const index = await inventoryService.getIndex(accountId, { force: options.force })
      const details = await resolveItemDetails(
        index.entries.map((entry) => entry.itemId),
        { requireClassification: true }
      )
      const classifications = new Map([...details].map(([itemId, item]) => [itemId, toClassification(item)]))
      const prices = await priceService.getPrices(itemIdsNeedingPrices(index.entries, classifications))
      return buildCleanupPlan({ fetchedAt: index.fetchedAt, entries: index.entries, classifications, prices })
    }
  }
}
