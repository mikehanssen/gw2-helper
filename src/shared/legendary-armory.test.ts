import { describe, expect, it } from 'vitest'
import { armoryTotals, filterLegendaryArmory } from '@shared/legendary-armory.ts'
import type { ArmoryCategory, ArmoryItem } from '@shared/legendary-armory.ts'

function item(itemId: number, name: string, count: number, maxCount: number): ArmoryItem {
  return { itemId, name, icon: null, count, maxCount }
}

const CATEGORIES: ArmoryCategory[] = [
  { id: 'weapons', name: 'Weapons', items: [item(1, 'Twilight', 2, 2), item(2, 'Sunrise', 0, 2)] },
  { id: 'trinkets', name: 'Trinkets', items: [item(3, 'Coalescence', 1, 2), item(4, 'Ad Infinitum', 0, 1)] }
]

describe('filterLegendaryArmory', () => {
  it('test_filter_emptyQueryAll_keepsEverything', () => {
    expect(filterLegendaryArmory(CATEGORIES, { query: ' ', status: 'all' })).toEqual(CATEGORIES)
  })

  it('test_filter_query_matchesAllWordsCaseInsensitive', () => {
    const result = filterLegendaryArmory(CATEGORIES, { query: 'AD inf', status: 'all' })

    expect(result).toEqual([{ id: 'trinkets', name: 'Trinkets', items: [item(4, 'Ad Infinitum', 0, 1)] }])
  })

  it('test_filter_unlocked_keepsItemsWithAnyCopy', () => {
    const result = filterLegendaryArmory(CATEGORIES, { query: '', status: 'unlocked' })

    expect(result.flatMap((category) => category.items.map((entry) => entry.itemId))).toEqual([1, 3])
  })

  it('test_filter_missing_dropsCategoriesLeftEmpty', () => {
    const result = filterLegendaryArmory(CATEGORIES, { query: 'sun', status: 'missing' })

    expect(result).toEqual([{ id: 'weapons', name: 'Weapons', items: [item(2, 'Sunrise', 0, 2)] }])
  })
})

describe('armoryTotals', () => {
  it('test_totals_countsUnlockedAndComplete', () => {
    expect(armoryTotals(CATEGORIES)).toEqual({ unlockedItems: 2, completeItems: 1, totalItems: 4 })
  })
})
