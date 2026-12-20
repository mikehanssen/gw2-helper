import { describe, expect, it, vi } from 'vitest'
import { createCraftableItemSearch } from '@main/crafting/craftable-item-search.ts'
import { buildDetailsResolver } from '@main/crafting/crafting-main-test-fixtures.ts'
import type { RecipeCatalogService } from '@main/crafting/recipe-catalog.ts'

const NAMES: Record<number, string> = {
  1: 'Gift of Legendary Runes',
  2: 'Legendary Rune',
  3: 'Legendary Sigil',
  4: 'Mystic Clover'
}

function buildCatalog(outputItemIds: readonly number[]): RecipeCatalogService {
  return { load: vi.fn(async () => ({ recipesByOutput: new Map(), outputItemIds })) }
}

describe('createCraftableItemSearch', () => {
  it('test_search_prefixMatches_rankFirst', async () => {
    const search = createCraftableItemSearch({ catalog: buildCatalog([1, 2, 3, 4]), resolveItemDetails: buildDetailsResolver(NAMES) })

    const names = (await search('legendary')).map((item) => item.name)

    expect(names).toEqual(['Legendary Rune', 'Legendary Sigil', 'Gift of Legendary Runes'])
  })

  it('test_search_numericQuery_matchesItemId', async () => {
    const search = createCraftableItemSearch({ catalog: buildCatalog([1, 2, 3, 4]), resolveItemDetails: buildDetailsResolver(NAMES) })

    expect((await search('4')).map((item) => item.itemId)).toEqual([4])
  })

  it('test_search_blankQuery_returnsNothingWithoutLoading', async () => {
    const catalog = buildCatalog([1])
    const search = createCraftableItemSearch({ catalog, resolveItemDetails: buildDetailsResolver(NAMES) })

    expect(await search('   ')).toEqual([])
    expect(catalog.load).not.toHaveBeenCalled()
  })

  it('test_search_itemsWithoutDetails_areSkipped', async () => {
    const search = createCraftableItemSearch({ catalog: buildCatalog([2, 404]), resolveItemDetails: buildDetailsResolver(NAMES) })

    expect((await search('e')).map((item) => item.itemId)).toEqual([2])
  })
})
