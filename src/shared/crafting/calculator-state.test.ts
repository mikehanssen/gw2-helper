import { describe, expect, it } from 'vitest'
import { calculateCrafting } from '@shared/crafting/calculate.ts'
import {
  DEFAULT_CALCULATOR_STATE,
  calculationKey,
  withAllExpanded,
  withOption,
  withOverride,
  withShoppingChecked,
  withTarget,
  withTargetAmount,
  withTargetItem,
  withTreeMode,
  withoutTarget
} from '@shared/crafting/calculator-state.ts'
import { ITEM, RUNE_PRICES, RUNE_RECIPES_BY_OUTPUT } from '@shared/crafting/crafting-test-fixtures.ts'
import { MAX_CALCULATOR_AMOUNT, MAX_CALCULATOR_ITEMS, calculatorStateSchema } from '@shared/crafting/types.ts'
import type { CalculatorState } from '@shared/crafting/types.ts'

function runeTrees(state: CalculatorState) {
  return calculateCrafting({
    state,
    recipesByOutput: RUNE_RECIPES_BY_OUTPUT,
    prices: RUNE_PRICES,
    owned: new Map(),
    unlockedRecipeIds: null,
    disciplineRatings: null,
    wallet: null
  }).trees
}

describe('calculator state', () => {
  it('test_defaultState_parsesFromEmptyObject', () => {
    expect(DEFAULT_CALCULATOR_STATE.targets).toEqual([])
    expect(DEFAULT_CALCULATOR_STATE.options).toEqual({
      priceSource: 'buy',
      useOwnMaterials: false,
      dailyCooldowns: 'craft',
      mysticForgePromotions: 'disallow',
      reduceByOwned: false
    })
  })

  it('test_stateSchema_invalidOverridePathOrAmount_isRejected', () => {
    expect(calculatorStateSchema.safeParse({ overrides: { 'abc<script>': 'buy' } }).success).toBe(false)
    expect(calculatorStateSchema.safeParse({ targets: [{ itemId: 1, amount: 0 }] }).success).toBe(false)
  })

  it('test_withTarget_existingItem_raisesAmount', () => {
    const state = withTarget(withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune), ITEM.rune, 2)

    expect(state.targets).toEqual([{ itemId: ITEM.rune, amount: 3 }])
  })

  it('test_withTarget_fullList_isUnchanged', () => {
    const full = Array.from({ length: MAX_CALCULATOR_ITEMS }, (_, index) => index + 1).reduce(
      (state, itemId) => withTarget(state, itemId),
      DEFAULT_CALCULATOR_STATE
    )

    expect(withTarget(full, 9999)).toBe(full)
  })

  it('test_withTargetAmount_outOfRange_isClamped', () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)

    expect(withTargetAmount(state, ITEM.rune, 0).targets[0]?.amount).toBe(1)
    expect(withTargetAmount(state, ITEM.rune, 1e9).targets[0]?.amount).toBe(MAX_CALCULATOR_AMOUNT)
  })

  it('test_withTargetItem_keepsAmountAndDropsOldOverrides', () => {
    const state = withOverride(withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune, 4), '100/200', 'buy')
    const swapped = withTargetItem(state, ITEM.rune, ITEM.giftOfRunes)

    expect(swapped.targets).toEqual([{ itemId: ITEM.giftOfRunes, amount: 4 }])
    expect(swapped.overrides).toEqual({})
  })

  it('test_withoutTarget_removesOnlyThatTreesPaths', () => {
    const state = withOverride(
      withOverride(withTarget(withTarget(DEFAULT_CALCULATOR_STATE, 1), 2), '1/5', 'buy'),
      '2/5',
      'craft'
    )

    expect(withoutTarget(state, 1).overrides).toEqual({ '2/5': 'craft' })
  })

  it('test_withOverride_null_clearsOverride', () => {
    const state = withOverride(withOverride(DEFAULT_CALCULATOR_STATE, '1/2', 'buy'), '1/2', null)

    expect(state.overrides).toEqual({})
  })

  it('test_withOption_doesNotMutateInput', () => {
    const next = withOption(DEFAULT_CALCULATOR_STATE, 'priceSource', 'sell')

    expect(next.options.priceSource).toBe('sell')
    expect(DEFAULT_CALCULATOR_STATE.options.priceSource).toBe('buy')
  })

  it('test_withTreeMode_craftAll_overridesEveryCraftableNode', () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)
    const crafted = withTreeMode(state, runeTrees(state), 'craft')

    expect(Object.keys(crafted.overrides).sort()).toEqual(['100', '100/200', '100/200/400', '100/200/700', '100/300'])
    expect(withTreeMode(crafted, runeTrees(crafted), 'best').overrides).toEqual({})
  })

  it('test_withTreeMode_buyAll_buysTargetParts', () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)

    expect(withTreeMode(state, runeTrees(state), 'buy').overrides).toEqual({ '100/200': 'buy', '100/300': 'buy' })
  })

  it('test_withAllExpanded_listsOnlyNodesWithChildren', () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)

    expect(withAllExpanded(state, runeTrees(state), true).expanded).toEqual([
      '100',
      '100/200',
      '100/200/400',
      '100/200/700',
      '100/300'
    ])
    expect(withAllExpanded(state, runeTrees(state), false).expanded).toEqual([])
  })

  it('test_withShoppingChecked_togglesWithoutDuplicates', () => {
    const checked = withShoppingChecked(withShoppingChecked(DEFAULT_CALCULATOR_STATE, 5, true), 5, true)

    expect(checked.checkedShopping).toEqual([5])
    expect(withShoppingChecked(checked, 5, false).checkedShopping).toEqual([])
  })
})

describe('calculationKey', () => {
  it('test_calculationKey_uiOnlyChange_isUnchanged', () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)

    expect(calculationKey(withShoppingChecked(state, 5, true))).toBe(calculationKey(state))
    expect(calculationKey(withOption(state, 'useOwnMaterials', true))).not.toBe(calculationKey(state))
  })
})
