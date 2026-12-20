import { describe, expect, it } from 'vitest'
import { applyCrafts, craftsExplained, tradedUnits, tradesWithin, totalCoin } from '@shared/trading-post.ts'
import type { SessionCraft, TradingPostTrade } from '@shared/trading-post.ts'

const CRAFT: SessionCraft = {
  recipeId: 1,
  outputItemId: 20,
  outputCount: 2,
  ingredients: [
    { itemId: 10, count: 3 },
    { itemId: 11, count: 1 }
  ],
  count: 5
}

function trade(itemId: number, quantity: number, at: string): TradingPostTrade {
  return { itemId, quantity, price: 10, at }
}

describe('craftsExplained', () => {
  it('test_craftsExplained_scarceIngredient_limitsCount', () => {
    const deltas = new Map([[20, 10], [10, -6], [11, -9]])

    expect(craftsExplained(CRAFT, deltas)).toBe(2)
  })

  it('test_craftsExplained_outputNotGained_isZero', () => {
    expect(craftsExplained(CRAFT, new Map([[10, -30], [11, -10]]))).toBe(0)
  })
})

describe('applyCrafts', () => {
  it('test_applyCrafts_explainedCraft_removesOutputAndIngredients', () => {
    const { deltas, counts } = applyCrafts(new Map([[20, 4], [10, -7], [11, -2], [99, 1]]), [CRAFT])

    expect(counts).toEqual([2])
    expect(deltas).toEqual(new Map([[20, 0], [10, -1], [11, 0], [99, 1]]))
  })
})

describe('tradesWithin', () => {
  it('test_tradesWithin_boundaries_excludesFromAndIncludesTo', () => {
    const trades = [trade(1, 1, '2026-12-18T10:00:00Z'), trade(2, 1, '2026-12-18T10:05:00Z'), trade(3, 1, '2026-12-18T10:06:00Z')]

    expect(tradesWithin(trades, '2026-12-18T10:00:00Z', '2026-12-18T10:05:00Z').map((entry) => entry.itemId)).toEqual([2])
    expect(tradesWithin(trades, null, null)).toHaveLength(3)
  })
})

describe('tradedUnits', () => {
  it('test_tradedUnits_repeatedItem_sumsQuantities', () => {
    expect(tradedUnits([trade(1, 2, ''), trade(1, 3, ''), trade(2, 1, '')])).toEqual(new Map([[1, 5], [2, 1]]))
  })
})

describe('totalCoin', () => {
  it('test_totalCoin_allHoldings_sumsWalletDeliveryAndOrders', () => {
    expect(totalCoin({ wallet: 100, delivery: 20, buyOrders: 3 })).toBe(123)
  })
})
