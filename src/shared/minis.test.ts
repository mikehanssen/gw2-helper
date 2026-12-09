import { describe, expect, it } from 'vitest'
import { cheapestCost, filterMinis, goldCostToComplete, goldToComplete, groupMinisBySource } from '@shared/minis.ts'
import type { MiniCost, MiniSource, Miniature } from '@shared/minis.ts'

function mini(
  id: number,
  name: string,
  order: number,
  isUnlocked: boolean,
  source: MiniSource = 'earned',
  price: number | null = null,
  costs: MiniCost[] = []
): Miniature {
  return { id, name, icon: '', order, isUnlocked, source, price, costs }
}

const MINIS = [
  mini(3, 'Mini Rytlock', 10, true),
  mini(1, 'Mini Servitor Golem', 5, false),
  mini(2, 'Mini Bear Cub', 5, true),
  mini(4, 'Mini Arctodus', 20, false)
]

const ALL = { query: '', status: 'all', sort: 'game' } as const

describe('filterMinis', () => {
  it('test_filter_gameOrder_sortsByOrderThenId', () => {
    expect(filterMinis(MINIS, ALL).map((entry) => entry.id)).toEqual([1, 2, 3, 4])
  })

  it('test_filter_unlockedAndLocked_splitByStatus', () => {
    expect(filterMinis(MINIS, { ...ALL, status: 'unlocked' }).map((entry) => entry.id)).toEqual([2, 3])
    expect(filterMinis(MINIS, { ...ALL, status: 'locked' }).map((entry) => entry.id)).toEqual([1, 4])
  })

  it('test_filter_query_matchesNameCaseInsensitive', () => {
    expect(filterMinis(MINIS, { ...ALL, query: '  GOLEM ' }).map((entry) => entry.id)).toEqual([1])
  })

  it('test_filter_sortByName', () => {
    expect(filterMinis(MINIS, { ...ALL, sort: 'name' }).map((entry) => entry.name)).toEqual([
      'Mini Arctodus',
      'Mini Bear Cub',
      'Mini Rytlock',
      'Mini Servitor Golem'
    ])
  })

  it('test_filter_sortByPrice_mostExpensiveFirstThenUnpricedInGameOrder', () => {
    const minis = [
      mini(1, 'Unpriced late', 9, false, 'earned'),
      mini(2, 'Cheap', 1, false, 'gold', 500),
      mini(3, 'No sellers', 1, false, 'gold', null),
      mini(4, 'Expensive', 5, true, 'gold', 90_000)
    ]

    expect(filterMinis(minis, { ...ALL, sort: 'price' }).map((entry) => entry.id)).toEqual([4, 2, 3, 1])
  })

  it('test_filter_doesNotMutateInput', () => {
    const copy = [...MINIS]
    filterMinis(MINIS, { ...ALL, sort: 'name' })
    expect(MINIS).toEqual(copy)
  })
})

describe('groupMinisBySource', () => {
  it('test_group_returnsEverySourceInFixedOrder', () => {
    const groups = groupMinisBySource([mini(1, 'A', 1, false, 'gold'), mini(2, 'B', 1, false, 'earned'), mini(3, 'C', 1, true, 'gold')])

    expect(groups.map((group) => [group.source, group.minis.map((entry) => entry.id)])).toEqual([
      ['earned', [2]],
      ['gems', []],
      ['gold', [1, 3]]
    ])
  })
})

describe('goldToComplete', () => {
  it('test_goldToComplete_sumsLockedPricedMinisOnly', () => {
    const minis = [
      mini(1, 'Locked priced', 1, false, 'gold', 1_500),
      mini(2, 'Unlocked priced', 1, true, 'gold', 9_999),
      mini(3, 'Locked no sellers', 1, false, 'gold', null),
      mini(4, 'Locked earned', 1, false)
    ]

    expect(goldToComplete(minis)).toBe(1_500)
  })
})

const GOLD_ONLY: MiniCost = { method: 'vendor', copper: 50_000, other: [] }
const KARMA: MiniCost = { method: 'vendor', copper: 10_000, other: [{ name: 'Karma', amount: 10_500 }] }
const CHEAP_FORGE: MiniCost = { method: 'forge', copper: 20_000, other: [] }

describe('cheapestCost', () => {
  it('test_cheapestCost_prefersGoldOnlyThenLeastGold', () => {
    expect(cheapestCost([KARMA, GOLD_ONLY, CHEAP_FORGE])).toBe(CHEAP_FORGE)
  })

  it('test_cheapestCost_onlyNonGoldRoutes_returnsFewestParts', () => {
    const twoParts: MiniCost = { method: 'vendor', copper: 0, other: [...KARMA.other, { name: 'Laurel', amount: 5 }] }
    expect(cheapestCost([twoParts, KARMA])).toBe(KARMA)
  })

  it('test_cheapestCost_noCosts_returnsNull', () => {
    expect(cheapestCost([])).toBeNull()
  })
})

describe('goldCostToComplete', () => {
  it('test_goldCostToComplete_sumsGoldPartOfCheapestRouteForLockedMinis', () => {
    const minis = [
      mini(1, 'Locked', 1, false, 'earned', null, [GOLD_ONLY, CHEAP_FORGE]),
      mini(2, 'Unlocked', 1, true, 'earned', null, [GOLD_ONLY]),
      mini(3, 'Locked karma', 1, false, 'earned', null, [KARMA]),
      mini(4, 'Locked unknown', 1, false)
    ]

    expect(goldCostToComplete(minis)).toBe(30_000)
  })
})
