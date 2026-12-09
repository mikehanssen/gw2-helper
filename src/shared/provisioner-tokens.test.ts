import { describe, expect, it } from 'vitest'
import {
  PROVISIONER_ITEM_IDS,
  PROVISIONER_MERCHANTS,
  PROVISIONER_TAB_NAMES,
  affordableProvisionerTokens,
  cheapestProvisionerTokens
} from '@shared/provisioner-tokens.ts'
import type { ProvisionerItem, ProvisionerMerchant } from '@shared/provisioner-tokens.ts'

const MERCHANTS: readonly ProvisionerMerchant[] = [
  {
    name: 'City Trader',
    location: 'City',
    waypoint: 'City Waypoint',
    waypointId: 10,
    tabs: [
      {
        name: 'City',
        options: [
          { itemId: 1, quantity: 5 },
          { itemId: 2, quantity: 1 }
        ]
      }
    ]
  },
  {
    name: 'Jungle Quartermaster',
    location: 'Verdant Brink',
    waypoint: 'Peak Waypoint',
    waypointId: 20,
    tabs: [
      { name: 'Expensive', options: [{ itemId: 4, quantity: 1 }] },
      { name: 'Cheap', options: [{ itemId: 3, quantity: 1 }] }
    ]
  }
]

const ITEMS = new Map<number, ProvisionerItem>([
  [1, { name: 'Ecto', icon: 'ecto.png', rarity: 'Rare' }],
  [2, { name: 'Rune', icon: null, rarity: 'Exotic' }]
])

describe('provisioner tokens', () => {
  it('test_cheapestProvisionerTokens_multipliesByQuantityAndPicksCheapestPerTab', () => {
    const merchants = cheapestProvisionerTokens(MERCHANTS, new Map([[1, 2000], [2, 9000], [3, 500], [4, 700]]), ITEMS)

    expect(merchants.map((merchant) => merchant.merchant)).toEqual(['City Trader', 'Jungle Quartermaster'])
    expect(merchants[0]?.tokens.map((token) => [token.itemId, token.cost])).toEqual([[2, 9000]])
    expect(merchants[1]?.tokens.map((token) => token.tab)).toEqual(['Cheap', 'Expensive'])
  })

  it('test_cheapestProvisionerTokens_unknownItem_fallsBackToId', () => {
    const [merchant] = cheapestProvisionerTokens(MERCHANTS.slice(1), new Map([[3, 500]]), ITEMS)

    expect(merchant?.tokens[0]).toMatchObject({ itemName: 'Item 3', icon: null, rarity: null })
  })

  it('test_cheapestProvisionerTokens_noListedOption_dropsMerchant', () => {
    expect(cheapestProvisionerTokens(MERCHANTS, new Map([[3, 500]]), ITEMS).map((merchant) => merchant.merchant)).toEqual([
      'Jungle Quartermaster'
    ])
  })

  it('test_affordableProvisionerTokens_keepsOnlyUnderOneGoldAndDropsEmptyMerchants', () => {
    const merchants = cheapestProvisionerTokens(MERCHANTS, new Map([[1, 2000], [2, 10_000], [3, 9_999], [4, 10_000]]), ITEMS)

    const affordable = affordableProvisionerTokens(merchants)

    expect(affordable.map((merchant) => merchant.merchant)).toEqual(['Jungle Quartermaster'])
    expect(affordable[0]?.tokens.map((token) => token.tab)).toEqual(['Cheap'])
  })

  it('test_provisionerData_namesUniqueAndItemIdsDeduplicated', () => {
    expect(new Set(PROVISIONER_TAB_NAMES).size).toBe(PROVISIONER_TAB_NAMES.length)
    expect(new Set(PROVISIONER_MERCHANTS.map((merchant) => merchant.name)).size).toBe(PROVISIONER_MERCHANTS.length)
    expect(new Set(PROVISIONER_ITEM_IDS).size).toBe(PROVISIONER_ITEM_IDS.length)
  })
})
