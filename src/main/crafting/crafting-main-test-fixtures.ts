import type { StoredRecipeCatalog } from '@main/crafting/recipe-catalog.ts'
import type { Recipe } from '@main/gw2/gw2-schemas.ts'
import type { CachedItemDetails } from '@main/inventory/item-details-repository.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { JsonFileStore } from '@main/storage/json-file-store.ts'

export function buildApiRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 1,
    output_item_id: 10,
    output_item_count: 1,
    ingredients: [{ type: 'Item', id: 20, count: 2 }],
    disciplines: ['Tailor'],
    min_rating: 400,
    flags: ['AutoLearned'],
    ...overrides
  }
}

/** An in-memory store with the same serialised `exclusive` contract as the file store. */
export function buildMemoryStore<T>(initial: T): JsonFileStore<T> & { current: () => T } {
  let value = initial
  let queue: Promise<unknown> = Promise.resolve()
  return {
    current: () => value,
    exclusive: (task) => {
      const run = queue.then(() =>
        task(value, async (next) => {
          value = next
        })
      )
      queue = run.catch(() => undefined)
      return run
    }
  }
}

export function emptyCatalogStore(): ReturnType<typeof buildMemoryStore<StoredRecipeCatalog>> {
  return buildMemoryStore<StoredRecipeCatalog>({ version: 1, fetchedAt: null, recipes: [] })
}

export function buildDetailsResolver(names: Readonly<Record<number, string>>): ItemDetailsResolver {
  return async (ids) =>
    new Map(
      ids.flatMap((id): [number, CachedItemDetails][] =>
        names[id] ? [[id, { name: names[id] ?? '', icon: null, rarity: 'Legendary' }]] : []
      )
    )
}
