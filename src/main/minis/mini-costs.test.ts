import { describe, expect, it } from 'vitest'
import type { MiniAcquisitionData } from '@main/minis/mini-acquisitions.ts'
import { buildMiniCosts, costPriceItemIds } from '@main/minis/mini-costs.ts'

const MINI_LLAMA = 63872
const MINI_FANCY_LLAMA = 69645
const MINI_GOLEM = 39712
const ESSENCE = 69647
const DYE = 20
const DYE_BOUND = 21

function data(overrides: Partial<MiniAcquisitionData> = {}): MiniAcquisitionData {
  return { vendorOffers: [], forgeRecipes: [], itemIdsByName: new Map(), ...overrides }
}

describe('buildMiniCosts', () => {
  it('test_build_vendorCoinAndGold_convertedToCopper', () => {
    const costs = buildMiniCosts(
      data({
        vendorOffers: [
          {
            itemId: MINI_GOLEM,
            itemName: 'Mini Red Siege Golem',
            costs: [
              { name: 'Coin', amount: 100_000 },
              { name: 'Gold', amount: 1 },
              { name: 'Guild Commendation', amount: 25 }
            ]
          }
        ]
      }),
      new Map()
    )

    expect(costs.get(MINI_GOLEM)).toEqual([
      { method: 'vendor', copper: 110_000, other: [{ name: 'Guild Commendation', amount: 25 }] }
    ])
  })

  it('test_build_itemCurrency_usesCheapestTradableVariant', () => {
    const costs = buildMiniCosts(
      data({
        vendorOffers: [{ itemId: MINI_LLAMA, itemName: 'Mini Llama', costs: [{ name: 'Unidentified Dye', amount: 4 }] }],
        itemIdsByName: new Map([['Unidentified Dye', [DYE, DYE_BOUND]]])
      }),
      new Map([
        [DYE, 150],
        [DYE_BOUND, null]
      ])
    )

    expect(costs.get(MINI_LLAMA)).toEqual([{ method: 'vendor', copper: 600, other: [] }])
  })

  it('test_build_forgeRecipe_untradableIngredientUsesItsVendorOffer', () => {
    const costs = buildMiniCosts(
      data({
        vendorOffers: [{ itemId: MINI_LLAMA, itemName: 'Mini Llama', costs: [{ name: 'Karma', amount: 1_000 }] }],
        forgeRecipes: [
          {
            itemId: MINI_FANCY_LLAMA,
            ingredients: [
              { name: 'Mini Llama', amount: 1 },
              { name: 'Mini Llama', amount: 2 },
              { name: 'Essence of Llamatic Elegance', amount: 1 },
              { name: 'Spirit Shard', amount: 5 }
            ]
          }
        ],
        itemIdsByName: new Map([
          ['Mini Llama', [MINI_LLAMA]],
          ['Essence of Llamatic Elegance', [ESSENCE]]
        ])
      }),
      new Map([[ESSENCE, 7_500]])
    )

    expect(costs.get(MINI_FANCY_LLAMA)).toEqual([
      {
        method: 'forge',
        copper: 7_500,
        other: [
          { name: 'Karma', amount: 3_000 },
          { name: 'Spirit Shard', amount: 5 }
        ]
      }
    ])
  })

  it('test_build_identicalOffersFromSeveralVendors_keptOnce', () => {
    const offer = { itemId: MINI_GOLEM, itemName: 'Mini Red Siege Golem', costs: [{ name: 'Karma', amount: 500 }] }

    const costs = buildMiniCosts(data({ vendorOffers: [offer, { ...offer }] }), new Map())

    expect(costs.get(MINI_GOLEM)).toHaveLength(1)
  })

  it('test_build_noData_returnsEmptyMap', () => {
    expect(buildMiniCosts(data(), new Map()).size).toBe(0)
  })
})

describe('costPriceItemIds', () => {
  it('test_costPriceItemIds_returnsDistinctIds', () => {
    const itemIdsByName = new Map([
      ['A', [1, 2]],
      ['B', [2, 3]]
    ])

    expect(costPriceItemIds(data({ itemIdsByName })).sort()).toEqual([1, 2, 3])
  })
})
