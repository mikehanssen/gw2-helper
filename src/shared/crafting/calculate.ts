import { calculateTree, mergeCurrencyAmounts } from '@shared/crafting/cheapest-tree.ts'
import type { TreeContext } from '@shared/crafting/cheapest-tree.ts'
import {
  craftingSteps,
  randomOutputItemIds,
  requiredDisciplines,
  requiredRecipes,
  shoppingRows,
  usedOwnedRows
} from '@shared/crafting/derived.ts'
import { createRecipePicker } from '@shared/crafting/recipe-choice.ts'
import { buildRecipeTree } from '@shared/crafting/recipe-tree.ts'
import type { RecipesByOutput } from '@shared/crafting/recipe-tree.ts'
import {
  BUYABLE_DAILY_COOLDOWN_ITEM_IDS,
  CURRENCY_DECISION_PRICES,
  MYSTIC_FORGE_PROMOTION_ITEM_IDS
} from '@shared/crafting/static-ids.ts'
import type {
  CalculatedNode,
  CalculatorOptions,
  CalculatorState,
  CraftingResult,
  CurrencyAmounts,
  CurrencyRequirement
} from '@shared/crafting/types.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'

export interface TpPrice {
  buy: number
  sell: number
}

export interface CraftingInput {
  state: Readonly<Pick<CalculatorState, 'targets' | 'options' | 'overrides'>>
  recipesByOutput: RecipesByOutput
  prices: ReadonlyMap<number, TpPrice>
  /** Owned count per item, excluding equipped gear. */
  owned: ReadonlyMap<number, number>
  unlockedRecipeIds: ReadonlySet<number> | null
  disciplineRatings: Readonly<Record<string, number>> | null
  /** Wallet balance per currency ID; null when it couldn't be read. */
  wallet: ReadonlyMap<number, number> | null
}

export type CraftingCalculation = Omit<CraftingResult, 'calculatedAt' | 'items' | 'currencies' | 'owned'>

export function forceBuyItemIds(options: Readonly<CalculatorOptions>): Set<number> {
  return new Set([
    ...(options.dailyCooldowns === 'buy' ? BUYABLE_DAILY_COOLDOWN_ITEM_IDS : []),
    ...(options.mysticForgePromotions === 'disallow' ? MYSTIC_FORGE_PROMOTION_ITEM_IDS : [])
  ])
}

export function currencyOpportunityCost(currencyCost: CurrencyAmounts): number {
  return Object.entries(currencyCost).reduce(
    (sum, [id, count]) => sum + (CURRENCY_DECISION_PRICES[Number(id)] ?? 0) * count,
    0
  )
}

function requirement(currencyId: number, needed: number, wallet: ReadonlyMap<number, number> | null): CurrencyRequirement {
  const owned = wallet === null ? null : (wallet.get(currencyId) ?? 0)
  return { currencyId, needed, owned, missing: owned === null ? 0 : Math.max(0, needed - owned) }
}

/** Coins first (the whole gold cost), then the other currencies, the biggest shortfall first. */
export function currencyRequirements(
  totalCost: number,
  currencyCost: CurrencyAmounts,
  wallet: ReadonlyMap<number, number> | null
): CurrencyRequirement[] {
  const coins = totalCost > 0 ? [requirement(COIN_CURRENCY_ID, Math.ceil(totalCost), wallet)] : []
  const others = Object.entries(currencyCost)
    .map(([id, count]) => requirement(Number(id), count, wallet))
    .sort((a, b) => b.missing - a.missing || a.currencyId - b.currencyId)
  return [...coins, ...others]
}

interface ReducedTargets {
  targets: CalculatorState['targets']
  subtracted: Record<number, number>
  /** Owned counts left after the subtraction, so "use own materials" can't use the same copies again. */
  remaining: Map<number, number>
}

/** "Reduce amount by owned items": the copies of each target already owned come off its amount. */
function reducedTargets(input: Readonly<CraftingInput>): ReducedTargets {
  const remaining = new Map(input.owned)
  if (!input.state.options.reduceByOwned) return { targets: input.state.targets, subtracted: {}, remaining }
  const subtracted: Record<number, number> = {}
  const targets = input.state.targets.map((target) => {
    const owned = Math.min(target.amount, remaining.get(target.itemId) ?? 0)
    remaining.set(target.itemId, (remaining.get(target.itemId) ?? 0) - owned)
    if (owned > 0) subtracted[target.itemId] = (subtracted[target.itemId] ?? 0) + owned
    return { ...target, amount: target.amount - owned }
  })
  return { targets, subtracted, remaining }
}

export function calculateCrafting(input: Readonly<CraftingInput>): CraftingCalculation {
  const { options, overrides } = input.state
  const context: TreeContext = {
    unitPrice: (itemId) => {
      const price = input.prices.get(itemId)?.[options.priceSource]
      return price ? price : null
    },
    forceBuy: forceBuyItemIds(options),
    overrides
  }
  const pickRecipe = createRecipePicker(input.recipesByOutput, context.unitPrice)
  const { targets, subtracted, remaining } = reducedTargets(input)
  const trees: CalculatedNode[] = targets
    .filter((target) => target.amount > 0)
    .map((target) => {
      const tree = buildRecipeTree(target.itemId, target.amount, pickRecipe)
      return calculateTree(tree, context, remaining, options.useOwnMaterials)
    })

  const currencyCost = mergeCurrencyAmounts(trees.map((tree) => tree.currencyCost))
  const totalCost = trees.reduce((sum, tree) => sum + tree.cost, 0)
  return {
    trees,
    totalCost,
    currencyCost,
    currencyOpportunityCost: currencyOpportunityCost(currencyCost),
    currencyRequirements: currencyRequirements(totalCost, currencyCost, input.wallet),
    subtractedTargets: subtracted,
    usedOwned: usedOwnedRows(trees),
    shopping: shoppingRows(trees),
    steps: craftingSteps(trees),
    requiredDisciplines: requiredDisciplines(trees, input.disciplineRatings),
    requiredRecipes: requiredRecipes(trees, input.unlockedRecipeIds),
    randomOutputItemIds: randomOutputItemIds(trees)
  }
}
