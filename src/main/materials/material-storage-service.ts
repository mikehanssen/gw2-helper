import type { MaterialSlot, MaterialStorage, MaterialStorageCategory } from '@shared/materials.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { MaterialCategory, MaterialStack } from '@main/gw2/gw2-schemas.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'

export interface MaterialStorageService {
  /** Always fetches the account's current storage; category names and item details come from caches. */
  getStorage: (accountId: string) => Promise<MaterialStorage>
}

interface MaterialStorageServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  itemDetails: ItemDetailsRepository
  now?: () => Date
}

function toSlot(stack: MaterialStack, details: CachedItemDetails | undefined): MaterialSlot {
  return {
    itemId: stack.id,
    name: details?.name ?? `Unknown item #${stack.id}`,
    icon: details?.icon ?? null,
    rarity: details?.rarity ?? null,
    count: stack.count
  }
}

/** Groups stacks by category in the in-game order; categories the API did not describe go last. */
function groupByCategory(
  stacks: readonly MaterialStack[],
  categories: readonly MaterialCategory[],
  details: ReadonlyMap<number, CachedItemDetails>
): MaterialStorageCategory[] {
  const stacksByCategory = new Map<number, MaterialStack[]>()
  for (const stack of stacks) {
    stacksByCategory.set(stack.category, [...(stacksByCategory.get(stack.category) ?? []), stack])
  }
  const known = [...categories].sort((a, b) => a.order - b.order)
  const knownIds = new Set(known.map((category) => category.id))
  const unknownIds = [...stacksByCategory.keys()].filter((id) => !knownIds.has(id))

  const describedGroups = known.map((category) => {
    const position = new Map(category.items.map((itemId, index) => [itemId, index]))
    const slots = [...(stacksByCategory.get(category.id) ?? [])].sort(
      (a, b) => (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity)
    )
    return { id: category.id, name: category.name, slots }
  })
  const undescribedGroups = unknownIds.map((id) => ({
    id,
    name: `Category #${id}`,
    slots: stacksByCategory.get(id) ?? []
  }))

  return [...describedGroups, ...undescribedGroups]
    .filter((group) => group.slots.length > 0)
    .map((group) => ({ ...group, slots: group.slots.map((stack) => toSlot(stack, details.get(stack.id))) }))
}

export function createMaterialStorageService({
  gw2Client,
  getApiKey,
  itemDetails,
  now = () => new Date()
}: Readonly<MaterialStorageServiceDeps>): MaterialStorageService {
  const resolveDetails = createItemDetailsResolver(gw2Client, itemDetails)
  // Categories are public and only change with game updates, so they are fetched once per launch.
  let categoriesRequest: Promise<MaterialCategory[]> | null = null

  function getCategories(): Promise<MaterialCategory[]> {
    categoriesRequest ??= gw2Client.getMaterialCategories().catch((error: unknown) => {
      categoriesRequest = null
      throw error
    })
    return categoriesRequest
  }

  return {
    getStorage: async (accountId) => {
      const apiKey = await getApiKey(accountId)
      const [stacks, categories] = await Promise.all([gw2Client.getMaterials(apiKey), getCategories()])
      const details = await resolveDetails(stacks.map((stack) => stack.id))
      return { fetchedAt: now().toISOString(), categories: groupByCategory(stacks, categories, details) }
    }
  }
}
