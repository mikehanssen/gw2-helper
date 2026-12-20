import { describe, expect, it } from 'vitest'
import { distinctItemIds, goldPerHour, unitValue, valueItemChanges, valueItemStacks } from '@shared/loot-value.ts'
import type { ItemValueInput, ItemValues } from '@shared/loot-value.ts'
import { buildItemChanges } from '@shared/session-test-fixtures.ts'

const TRADABLE: ItemValueInput = { buy: 100, sell: 120, vendorValue: 8, flags: [] }
const BOUND: ItemValueInput = { buy: null, sell: null, vendorValue: 30, flags: ['AccountBound'] }
const NO_SELL: ItemValueInput = { buy: null, sell: null, vendorValue: 30, flags: ['AccountBound', 'NoSell'] }

function change(itemId: number, before: number, after: number) {
  return { itemId, name: `Item ${itemId}`, icon: null, rarity: null, before, after }
}

describe('unitValue', () => {
  it('test_unitValue_instantSell_usesBuyOrderAfterFees', () => {
    expect(unitValue(TRADABLE, 'instant-sell')).toEqual({ unitValue: 85, basis: 'trading-post' })
  })

  it('test_unitValue_listing_usesSellListingAfterFees', () => {
    expect(unitValue(TRADABLE, 'listing')).toEqual({ unitValue: 102, basis: 'trading-post' })
  })

  it('test_unitValue_vendorMode_usesVendorValue', () => {
    expect(unitValue(TRADABLE, 'vendor')).toEqual({ unitValue: 8, basis: 'vendor' })
  })

  it('test_unitValue_accountBound_fallsBackToVendor', () => {
    expect(unitValue(BOUND, 'instant-sell')).toEqual({ unitValue: 30, basis: 'vendor' })
  })

  it('test_unitValue_noSellAndUntradable_isWorthNothing', () => {
    expect(unitValue(NO_SELL, 'listing')).toEqual({ unitValue: 0, basis: 'none' })
  })
})

describe('valueItemChanges', () => {
  it('test_valueItemChanges_gainsAndLosses_netTotal', () => {
    const values: ItemValues = { '1': TRADABLE, '2': BOUND }
    const result = valueItemChanges(
      buildItemChanges({ inventory: [change(1, 0, 10), change(2, 3, 1)], materials: [] }),
      values,
      'instant-sell'
    )

    expect(result.byItemId.get(1)).toEqual({ unitValue: 85, total: 850, basis: 'trading-post' })
    expect(result.byItemId.get(2)?.total).toBe(-60)
    expect(result.itemTotal).toBe(790)
  })

  it('test_valueItemChanges_depositToMaterialStorage_netsToZero', () => {
    const result = valueItemChanges(
      buildItemChanges({ inventory: [change(1, 5, 0)], materials: [change(1, 0, 5)] }),
      { '1': TRADABLE },
      'instant-sell'
    )

    expect(result.itemTotal).toBe(0)
    expect(result.byItemId.get(1)?.total).toBe(0)
  })

  it('test_valueItemChanges_missingValue_countsAsZero', () => {
    const result = valueItemChanges(buildItemChanges({ inventory: [change(9, 0, 4)], materials: [] }), {}, 'listing')

    expect(result.byItemId.get(9)).toEqual({ unitValue: 0, total: 0, basis: 'none' })
    expect(result.itemTotal).toBe(0)
  })
})

describe('goldPerHour', () => {
  it('test_goldPerHour_halfHourSession_doublesTotal', () => {
    expect(goldPerHour(10_000, '2026-12-01T10:00:00Z', '2026-12-01T10:30:00Z')).toBe(20_000)
  })

  it('test_goldPerHour_underAMinute_returnsNull', () => {
    expect(goldPerHour(10_000, '2026-12-01T10:00:00Z', '2026-12-01T10:00:30Z')).toBeNull()
  })
})

describe('valueItemStacks', () => {
  it('test_valueItemStacks_repeatedStacks_sumsCountTimesUnitValue', () => {
    const values: ItemValues = { '1': TRADABLE, '2': BOUND }
    const result = valueItemStacks(
      [
        { itemId: 1, count: 250 },
        { itemId: 2, count: 2 },
        { itemId: 1, count: 10 }
      ],
      values,
      'instant-sell'
    )

    expect(result.total).toBe(260 * 85 + 2 * 30)
    expect(result.unitValues.get(1)).toEqual({ unitValue: 85, basis: 'trading-post' })
    expect(result.unitValues.get(2)).toEqual({ unitValue: 30, basis: 'vendor' })
  })

  it('test_valueItemStacks_itemWithoutValue_countsAsZero', () => {
    const result = valueItemStacks([{ itemId: 9, count: 5 }], { '1': TRADABLE }, 'listing')

    expect(result.total).toBe(0)
    expect(result.unitValues.has(9)).toBe(false)
  })

  it('test_valueItemStacks_noStacks_isZero', () => {
    expect(valueItemStacks([], {}, 'vendor').total).toBe(0)
  })
})

describe('distinctItemIds', () => {
  it('test_distinctItemIds_duplicatesAndOrder_returnsSortedUniqueIds', () => {
    expect(distinctItemIds([{ itemId: 3, count: 1 }, { itemId: 1, count: 2 }, { itemId: 3, count: 4 }])).toEqual([1, 3])
  })
})
