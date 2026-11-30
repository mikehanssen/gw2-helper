import { describe, expect, it } from 'vitest'
import { isInventoryStale, searchInventory } from '@shared/inventory.ts'
import type { InventoryEntry, InventoryIndex } from '@shared/inventory.ts'

function entry(itemId: number, name: string, total: number): InventoryEntry {
  return { itemId, name, icon: null, rarity: null, total, locations: [{ kind: 'bank', character: null, count: total }] }
}

const INDEX: InventoryIndex = {
  fetchedAt: '2026-11-30T12:00:00.000Z',
  entries: [
    entry(19721, 'Glob of Ectoplasm', 412),
    entry(19675, 'Mystic Clover', 9),
    entry(24295, 'Vial of Powerful Blood', 300),
    entry(1, 'Powerful Potion of Ghost Slaying', 3),
    entry(2, 'Énergie Crystal', 1)
  ]
}

describe('searchInventory', () => {
  it('test_search_substring_isCaseInsensitive', () => {
    expect(searchInventory(INDEX, 'ECTO', 10).map((item) => item.itemId)).toEqual([19721])
  })

  it('test_search_allWordsMustMatch', () => {
    expect(searchInventory(INDEX, 'powerful blood', 10).map((item) => item.itemId)).toEqual([24295])
  })

  it('test_search_prefixRanksBeforeLargerStacks', () => {
    expect(searchInventory(INDEX, 'powerful', 10).map((item) => item.itemId)).toEqual([1, 24295])
  })

  it('test_search_numericQuery_matchesItemId', () => {
    expect(searchInventory(INDEX, '19675', 10).map((item) => item.name)).toEqual(['Mystic Clover'])
  })

  it('test_search_ignoresAccents', () => {
    expect(searchInventory(INDEX, 'energie', 10)).toHaveLength(1)
  })

  it('test_search_blankQuery_returnsNothingAndLimitApplies', () => {
    expect(searchInventory(INDEX, '   ', 10)).toEqual([])
    expect(searchInventory(INDEX, 'o', 2)).toHaveLength(2)
  })
})

describe('isInventoryStale', () => {
  const fetchedAt = '2026-11-30T12:00:00.000Z'

  it('test_isStale_underFifteenMinutes_isFresh', () => {
    expect(isInventoryStale(fetchedAt, new Date('2026-11-30T12:14:59.000Z'))).toBe(false)
  })

  it('test_isStale_atFifteenMinutes_isStale', () => {
    expect(isInventoryStale(fetchedAt, new Date('2026-11-30T12:15:00.000Z'))).toBe(true)
  })
})
