import { describe, expect, it } from 'vitest'
import { filterMaterialStorage, materialTotals } from '@shared/materials.ts'
import type { MaterialSlot, MaterialStorageCategory } from '@shared/materials.ts'

function slot(itemId: number, name: string, count: number): MaterialSlot {
  return { itemId, name, icon: null, rarity: null, count }
}

const CATEGORIES: MaterialStorageCategory[] = [
  { id: 5, name: 'Basic', slots: [slot(1, 'Iron Ore', 250), slot(2, 'Mithril Ore', 0)] },
  { id: 37, name: 'Rare', slots: [slot(3, 'Glob of Ectoplasm', 412), slot(4, 'Énergie Crystal', 0)] }
]

describe('filterMaterialStorage', () => {
  it('test_filter_emptyQuery_keepsEverything', () => {
    expect(filterMaterialStorage(CATEGORIES, { query: '  ', isInStockOnly: false })).toEqual(CATEGORIES)
  })

  it('test_filter_query_matchesAllWordsAccentInsensitive', () => {
    const result = filterMaterialStorage(CATEGORIES, { query: 'energie CRYSTAL', isInStockOnly: false })

    expect(result).toEqual([{ id: 37, name: 'Rare', slots: [slot(4, 'Énergie Crystal', 0)] }])
  })

  it('test_filter_inStockOnly_dropsEmptySlotsAndCategories', () => {
    const result = filterMaterialStorage(CATEGORIES, { query: 'ore', isInStockOnly: true })

    expect(result).toEqual([{ id: 5, name: 'Basic', slots: [slot(1, 'Iron Ore', 250)] }])
  })
})

describe('materialTotals', () => {
  it('test_totals_countsFilledSlotsAndItems', () => {
    expect(materialTotals(CATEGORIES)).toEqual({ filledSlots: 2, totalSlots: 4, itemCount: 662 })
  })
})
