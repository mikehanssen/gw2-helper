import { describe, expect, it } from 'vitest'
import type { ItemValueInput } from '@shared/loot-value.ts'
import { breakdownSession, sessionTimeline } from '@shared/session-breakdown.ts'
import { buildItemChange, buildItemChanges, buildWalletSession } from '@shared/session-test-fixtures.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'
import type { SessionCraft } from '@shared/trading-post.ts'

/** 85 copper each at instant sell (100 after the 15% fees). */
const ECTO: ItemValueInput = { buy: 100, sell: 120, vendorValue: 8, flags: [] }
const BOUND: ItemValueInput = { buy: null, sell: null, vendorValue: 30, flags: ['AccountBound'] }

const T0 = '2026-12-18T10:00:00.000Z'
const T1 = '2026-12-18T10:05:00.000Z'
const T2 = '2026-12-18T10:10:00.000Z'
const BETWEEN_T1_AND_T2 = '2026-12-18T10:07:00.000Z'

function checkpoint(at: string, wallet: number, itemDeltas: Record<string, number> = {}, delivery = 0): SessionCheckpoint {
  return { at, coin: { wallet, delivery, buyOrders: 0 }, currencyDeltas: {}, itemDeltas }
}

describe('breakdownSession', () => {
  it('test_breakdownSession_earnThenBuyOnTradingPost_keepsWhatWasEarned', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 1_000), checkpoint(T1, 3_000), checkpoint(T2, 1_500, { '7': 1 })],
      itemChanges: buildItemChanges({ delivery: [buildItemChange(7, 0, 1)] }),
      itemValues: { '7': ECTO },
      trades: { purchases: [{ itemId: 7, quantity: 1, price: 1_500, at: BETWEEN_T1_AND_T2 }], sales: [] }
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({
      earned: 2_000,
      coinIncome: 2_000,
      loot: 0,
      spent: 0,
      bought: 1_500,
      net: 2_000
    })
  })

  it('test_breakdownSession_buyWithinOneInterval_addsPurchaseBackToIncome', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 1_000), checkpoint(T2, 1_500, { '7': 1 })],
      itemChanges: buildItemChanges({ delivery: [buildItemChange(7, 0, 1)] }),
      itemValues: { '7': ECTO },
      trades: { purchases: [{ itemId: 7, quantity: 1, price: 1_500, at: BETWEEN_T1_AND_T2 }], sales: [] }
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({ earned: 2_000, bought: 1_500, net: 2_000 })
  })

  it('test_breakdownSession_coinSpentBetweenSnapshots_countsIncomeAndSpending', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 1_000), checkpoint(T1, 3_000), checkpoint(T2, 1_000)],
      itemChanges: buildItemChanges(),
      itemValues: {}
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({ earned: 2_000, spent: 2_000, net: 0 })
  })

  it('test_breakdownSession_craftFromConsumedIngredients_isNeutral', () => {
    const craft: SessionCraft = {
      recipeId: 1,
      outputItemId: 20,
      outputCount: 1,
      ingredients: [{ itemId: 10, count: 5 }],
      count: 1
    }
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 0), checkpoint(T1, 0, { '10': -5, '20': 1 })],
      itemChanges: buildItemChanges({
        inventory: [buildItemChange(20, 0, 1)],
        materials: [buildItemChange(10, 5, 0)]
      }),
      itemValues: { '10': ECTO, '20': BOUND },
      crafts: [craft]
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({ crafted: 1, usedUp: 0, loot: 0, net: 0 })
  })

  it('test_breakdownSession_sellOwnedStock_countsProceedsAsEarnedAndItemAsSold', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 0), checkpoint(T1, 0, { '7': -1 }, 102)],
      itemChanges: buildItemChanges({ listings: [buildItemChange(7, 1, 0)] }),
      itemValues: { '7': ECTO },
      trades: { purchases: [], sales: [{ itemId: 7, quantity: 1, price: 120, at: T1 }] }
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({ earned: 102, sold: 85, usedUp: 0, net: 17 })
  })

  it('test_breakdownSession_itemsConsumed_countsAsUsedUp', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 0), checkpoint(T1, 0, { '7': -2 })],
      itemChanges: buildItemChanges({ inventory: [buildItemChange(7, 2, 0)] }),
      itemValues: { '7': ECTO }
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({ usedUp: 170, earned: 0, net: -170 })
  })

  it('test_breakdownSession_olderSessionWithoutSnapshots_usesStartAndEnd', () => {
    const session = buildWalletSession({
      changes: [{ id: 1, name: 'Coin', icon: '', before: 1_000, after: 1_500 }],
      itemChanges: buildItemChanges({ inventory: [buildItemChange(7, 0, 2)] }),
      itemValues: { '7': ECTO }
    })

    expect(breakdownSession(session, 'instant-sell')).toMatchObject({
      coinIncome: 500,
      loot: 170,
      earned: 670,
      net: 670,
      hasItemValues: true
    })
  })

  it('test_breakdownSession_noItemValues_reportsItemsUnpriced', () => {
    const session = buildWalletSession({
      changes: [{ id: 1, name: 'Coin', icon: '', before: 1_000, after: 1_500 }],
      itemChanges: buildItemChanges({ inventory: [buildItemChange(7, 0, 2)] })
    })

    expect(breakdownSession(session, 'listing')).toMatchObject({ earned: 500, loot: 0, hasItemValues: false })
  })
})

describe('sessionTimeline', () => {
  it('test_sessionTimeline_earnThenSpend_tracksRunningTotals', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 1_000), checkpoint(T1, 3_000), checkpoint(T2, 1_000)],
      itemChanges: buildItemChanges(),
      itemValues: {}
    })

    expect(sessionTimeline(session, 'instant-sell')).toEqual([
      { at: T0, earned: 0, outgoing: 0, net: 0 },
      { at: T1, earned: 2_000, outgoing: 0, net: 2_000 },
      { at: T2, earned: 2_000, outgoing: 2_000, net: 0 }
    ])
  })

  it('test_sessionTimeline_lootLaterUsedUp_showsGainThenLoss', () => {
    const session = buildWalletSession({
      checkpoints: [checkpoint(T0, 0), checkpoint(T1, 0, { '7': 2 }), checkpoint(T2, 0, { '7': -2 })],
      itemChanges: buildItemChanges(),
      itemValues: { '7': ECTO }
    })

    expect(sessionTimeline(session, 'instant-sell').map((point) => point.net)).toEqual([0, 170, 0])
  })

  it('test_sessionTimeline_noSnapshots_isEmpty', () => {
    expect(sessionTimeline(buildWalletSession(), 'vendor')).toEqual([])
  })
})
