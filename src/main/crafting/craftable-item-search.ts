import { fetchInBatches } from '@main/crafting/batched-fetch.ts'
import type { RecipeCatalogService } from '@main/crafting/recipe-catalog.ts'
import { toItemRef } from '@main/inventory/item-details-resolver.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { ItemRef } from '@shared/characters.ts'
import { matchesQueryWords, normalizeSearchText, toQueryWords } from '@shared/search-text.ts'

export const CRAFTABLE_SEARCH_LIMIT = 20

export type CraftableItemSearch = (query: string) => Promise<ItemRef[]>

interface CraftableItemSearchDeps {
  catalog: RecipeCatalogService
  resolveItemDetails: ItemDetailsResolver
}

/** Names that start with the query first, then shorter (closer) names, then alphabetical. */
function rank(items: readonly ItemRef[], query: string): ItemRef[] {
  const needle = normalizeSearchText(query)
  const startsWith = (item: ItemRef): number => (normalizeSearchText(item.name).startsWith(needle) ? 0 : 1)
  return [...items].sort(
    (a, b) => startsWith(a) - startsWith(b) || a.name.length - b.name.length || a.name.localeCompare(b.name)
  )
}

/**
 * Searches every item some recipe makes. Names come from the permanent item details cache, so only the first search
 * after install fetches them (about 70 pages); later searches are local.
 */
export function createCraftableItemSearch({ catalog, resolveItemDetails }: Readonly<CraftableItemSearchDeps>): CraftableItemSearch {
  let index: Promise<ItemRef[]> | null = null

  function loadIndex(): Promise<ItemRef[]> {
    index ??= catalog
      .load()
      .then(async ({ outputItemIds }) => {
        // Batched so each batch lands in the permanent details cache even if a later one fails.
        const fetched = await fetchInBatches(outputItemIds, async (batch) => [...(await resolveItemDetails(batch))])
        const details = new Map(fetched)
        return outputItemIds.filter((id) => details.has(id)).map((id) => toItemRef(id, details.get(id)))
      })
      .catch((error: unknown) => {
        index = null
        throw error
      })
    return index
  }

  return async (query) => {
    const words = toQueryWords(query)
    if (words.length === 0) return []
    const items = await loadIndex()
    const numericId = Number(query.trim())
    const matches = items.filter((item) => item.itemId === numericId || matchesQueryWords(item.name, words))
    return rank(matches, query).slice(0, CRAFTABLE_SEARCH_LIMIT)
  }
}
