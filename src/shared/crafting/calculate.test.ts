import { describe, expect, it } from 'vitest'
import { calculateCrafting } from '@shared/crafting/calculate.ts'
import type { CraftingCalculation, CraftingInput } from '@shared/crafting/calculate.ts'
import { DEFAULT_CALCULATOR_STATE } from '@shared/crafting/calculator-state.ts'
import {
  ITEM,
  PROVISIONER_TOKEN,
  RUNE_PRICES,
  RUNE_RECIPES_BY_OUTPUT,
  buildRecipe
} from '@shared/crafting/crafting-test-fixtures.ts'
import { indexRecipes } from '@shared/crafting/recipe-tree.ts'
import { MYSTIC_FORGE_PROMOTION_ITEM_IDS } from '@shared/crafting/static-ids.ts'
import type { CalculatedNode, CalculatorOptions, NodeOverride } from '@shared/crafting/types.ts'

function buildInput(
  options: Partial<CalculatorOptions> = {},
  extra: Partial<Omit<CraftingInput, 'state'>> & {
    overrides?: Record<string, NodeOverride>
    targets?: CraftingInput['state']['targets']
  } = {}
): CraftingInput {
  const { overrides = {}, targets = [{ itemId: ITEM.rune, amount: 1 }], ...rest } = extra
  return {
    state: {
      targets,
      options: { ...DEFAULT_CALCULATOR_STATE.options, ...options },
      overrides
    },
    recipesByOutput: RUNE_RECIPES_BY_OUTPUT,
    prices: RUNE_PRICES,
    owned: new Map(),
    unlockedRecipeIds: null,
    disciplineRatings: null,
    wallet: null,
    ...rest
  }
}

function findIn(node: CalculatedNode, path: string): CalculatedNode | undefined {
  if (node.path === path) return node
  for (const component of node.components) {
    const found = findIn(component, path)
    if (found) return found
  }
  return undefined
}

function findNode(result: CraftingCalculation, path: string): CalculatedNode | undefined {
  return result.trees.map((tree) => findIn(tree, path)).find(Boolean)
}

function shoppingCount(result: ReturnType<typeof calculateCrafting>, itemId: number): number | undefined {
  return result.shopping.find((row) => row.itemId === itemId)?.count
}

describe('calculateCrafting', () => {
  it('test_calculateCrafting_randomYield_craftsEnoughForAverageOutput', () => {
    const result = calculateCrafting(buildInput())
    const clover = findNode(result, '100/200/400')

    expect(clover?.craftCount).toBe(65)
    expect(shoppingCount(result, ITEM.coin)).toBe(65)
    expect(shoppingCount(result, ITEM.ecto)).toBe(165)
    expect(result.randomOutputItemIds).toEqual([ITEM.clover])
  })

  it('test_calculateCrafting_cheaperToCraft_craftsAndBuysIngredients', () => {
    const result = calculateCrafting(buildInput())

    expect(findNode(result, '100/200/700')?.action).toBe('craft')
    expect(shoppingCount(result, ITEM.mote)).toBe(50)
    expect(shoppingCount(result, ITEM.crystal)).toBeUndefined()
  })

  it('test_calculateCrafting_totalCost_sumsBoughtItemsAtChosenPrice', () => {
    const buyOrder = calculateCrafting(buildInput({ priceSource: 'buy' }))
    const instant = calculateCrafting(buildInput({ priceSource: 'sell' }))

    expect(buyOrder.totalCost).toBe(65 * 19702 + 165 * 1900 + 50 * 100)
    expect(instant.totalCost).toBe(65 * 20500 + 165 * 2000 + 50 * 120)
  })

  it('test_calculateCrafting_merchantRecipe_addsCurrencyCostSeparately', () => {
    const result = calculateCrafting(buildInput())

    expect(findNode(result, '100/300')?.action).toBe('merchant')
    expect(result.currencyCost).toEqual({ [PROVISIONER_TOKEN]: 50 })
    expect(result.currencyOpportunityCost).toBe(50 * 3600)
  })

  it('test_calculateCrafting_buyOverride_buysInsteadOfCrafting', () => {
    const result = calculateCrafting(buildInput({}, { overrides: { '100/200/700': 'buy' } }))

    expect(findNode(result, '100/200/700')?.action).toBe('buy')
    expect(shoppingCount(result, ITEM.crystal)).toBe(5)
    expect(shoppingCount(result, ITEM.mote)).toBeUndefined()
  })

  it('test_calculateCrafting_ignoreOverride_dropsSubtreeFromCostAndShopping', () => {
    const result = calculateCrafting(buildInput({}, { overrides: { '100/200/400': 'ignore' } }))

    expect(findNode(result, '100/200/400')?.cost).toBe(0)
    expect(shoppingCount(result, ITEM.coin)).toBeUndefined()
    expect(shoppingCount(result, ITEM.ecto)).toBe(100)
  })

  it('test_calculateCrafting_useOwnMaterials_subtractsOwnedOnce', () => {
    const owned = new Map([[ITEM.ecto, 130]])
    const result = calculateCrafting(buildInput({ useOwnMaterials: true }, { owned }))

    expect(shoppingCount(result, ITEM.ecto)).toBe(35)
    expect(result.usedOwned).toEqual([{ itemId: ITEM.ecto, count: 130 }])
  })

  it('test_calculateCrafting_ownedIntermediate_skipsItsSubtree', () => {
    const owned = new Map([[ITEM.clover, 20]])
    const result = calculateCrafting(buildInput({ useOwnMaterials: true }, { owned }))

    expect(findNode(result, '100/200/400')?.craftCount).toBe(0)
    expect(shoppingCount(result, ITEM.coin)).toBeUndefined()
  })

  it('test_calculateCrafting_ownMaterialsOff_ignoresOwnedItems', () => {
    const result = calculateCrafting(buildInput({ useOwnMaterials: false }, { owned: new Map([[ITEM.ecto, 500]]) }))

    expect(shoppingCount(result, ITEM.ecto)).toBe(165)
    expect(result.usedOwned).toEqual([])
  })

  it('test_calculateCrafting_reduceByOwned_lowersTargetAmount', () => {
    const owned = new Map([[ITEM.rune, 1]])
    const result = calculateCrafting(buildInput({ reduceByOwned: true }, { owned }))

    expect(result.trees).toEqual([])
    expect(result.subtractedTargets).toEqual({ [ITEM.rune]: 1 })
    expect(result.totalCost).toBe(0)
  })

  it('test_calculateCrafting_promotionsDisallowed_forcesPromotionsToBeBought', () => {
    const [promotion = 0] = MYSTIC_FORGE_PROMOTION_ITEM_IDS
    const recipesByOutput = indexRecipes([
      buildRecipe({ outputItemId: 1, ingredients: [{ type: 'Item', id: promotion, count: 1 }] }),
      buildRecipe({ outputItemId: promotion, ingredients: [{ type: 'Item', id: 2, count: 1 }] })
    ])
    const prices = new Map([
      [promotion, { buy: 1000, sell: 1000 }],
      [2, { buy: 1, sell: 1 }]
    ])
    const extra = { recipesByOutput, prices, targets: [{ itemId: 1, amount: 1 }] }
    const allowed = calculateCrafting(buildInput({ mysticForgePromotions: 'allow' }, extra))
    const disallowed = calculateCrafting(buildInput({ mysticForgePromotions: 'disallow' }, extra))

    expect(findNode(allowed, `1/${promotion}`)?.action).toBe('craft')
    expect(findNode(disallowed, `1/${promotion}`)?.action).toBe('buy')
  })

  it('test_calculateCrafting_selfReferencingRecipe_stopsAtCycle', () => {
    const recipesByOutput = indexRecipes([
      buildRecipe({
        outputItemId: 1,
        outputCount: 7,
        ingredients: [
          { type: 'Item', id: 1, count: 1 },
          { type: 'Item', id: 2, count: 50 }
        ]
      })
    ])
    const prices = new Map([[2, { buy: 10, sell: 10 }]])
    const result = calculateCrafting(buildInput({}, { recipesByOutput, prices, targets: [{ itemId: 1, amount: 7 }] }))
    const inner = findNode(result, '1/1')

    expect(inner?.canCraft).toBe(false)
    expect(inner?.action).toBe('unavailable')
    expect(shoppingCount(result, 1)).toBe(1)
  })

  it('test_calculateCrafting_untradableWithoutRecipe_isListedWithoutPrice', () => {
    const recipesByOutput = indexRecipes([
      buildRecipe({ outputItemId: 1, ingredients: [{ type: 'Item', id: 3, count: 4 }] })
    ])
    const result = calculateCrafting(buildInput({}, { recipesByOutput, prices: new Map(), targets: [{ itemId: 1, amount: 1 }] }))

    expect(result.shopping).toEqual([{ itemId: 3, count: 4, priceEach: null, total: null }])
    expect(result.totalCost).toBe(0)
  })

  it('test_calculateCrafting_requiredRecipesAndDisciplines_reflectAccount', () => {
    const result = calculateCrafting(
      buildInput({}, { unlockedRecipeIds: new Set(), disciplineRatings: { Tailor: 500, Armorsmith: 0 } })
    )

    expect(result.requiredRecipes).toEqual([
      { itemId: ITEM.crystal, recipeId: 9, disciplines: ['Tailor', 'Armorsmith'], minRating: 400, isUnlocked: false }
    ])
    expect(result.requiredDisciplines).toEqual([
      { disciplines: ['Armorsmith', 'Tailor'], rating: 400, bestRating: 500, isMet: true }
    ])
  })

  it('test_calculateCrafting_unknownAccountData_leavesStatusNull', () => {
    const result = calculateCrafting(buildInput())

    expect(result.requiredRecipes[0]?.isUnlocked).toBeNull()
    expect(result.requiredDisciplines[0]?.isMet).toBeNull()
  })

  it('test_calculateCrafting_wallet_flagsMissingCurrency', () => {
    const wallet = new Map([
      [1, 10_000_000],
      [PROVISIONER_TOKEN, 20]
    ])
    const result = calculateCrafting(buildInput({}, { wallet }))

    expect(result.currencyRequirements).toEqual([
      { currencyId: 1, needed: result.totalCost, owned: 10_000_000, missing: 0 },
      { currencyId: PROVISIONER_TOKEN, needed: 50, owned: 20, missing: 30 }
    ])
  })

  it('test_calculateCrafting_missingCurrencyInWallet_countsAsZero', () => {
    const result = calculateCrafting(buildInput({}, { wallet: new Map() }))

    expect(result.currencyRequirements.find((row) => row.currencyId === PROVISIONER_TOKEN)).toEqual({
      currencyId: PROVISIONER_TOKEN,
      needed: 50,
      owned: 0,
      missing: 50
    })
  })

  it('test_calculateCrafting_unknownWallet_leavesOwnedNull', () => {
    const result = calculateCrafting(buildInput())

    expect(result.currencyRequirements.every((row) => row.owned === null && row.missing === 0)).toBe(true)
  })

  it('test_calculateCrafting_steps_orderDeepestFirstWithMerchantBeforeCraft', () => {
    const result = calculateCrafting(buildInput())

    expect(result.steps.map((step) => [step.verb, step.itemId])).toEqual([
      ['craft', ITEM.clover],
      ['craft', ITEM.crystal],
      ['buy', ITEM.giftOfCraftsmanship],
      ['craft', ITEM.giftOfRunes],
      ['craft', ITEM.rune]
    ])
    expect(result.steps.find((step) => step.itemId === ITEM.crystal)?.ingredients).toEqual([
      { kind: 'item', id: ITEM.mote, count: 50 }
    ])
  })
})
