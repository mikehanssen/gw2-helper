// The craft-or-buy decision follows gw2efficiency's MIT-licensed recipe-calculation package
// (github.com/gw2efficiency/recipe-calculation): price every node per unit bottom-up, pick the cheaper of crafting
// and buying, then walk the tree top-down to work out quantities, owned materials used and the total cost.

import { CURRENCY_DECISION_PRICES } from '@shared/crafting/static-ids.ts'
import type { RecipeTreeNode } from '@shared/crafting/recipe-tree.ts'
import type {
  CalculatedNode,
  CurrencyAmounts,
  NodeAction,
  NodeOverride,
  RecipeSummary
} from '@shared/crafting/types.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'

export interface TreeContext {
  /** TP unit price for the chosen price source; missing or 0 means it can't be bought. */
  unitPrice: (itemId: number) => number | null
  forceBuy: ReadonlySet<number>
  overrides: Readonly<Record<string, NodeOverride>>
}

interface DecidedNode extends RecipeTreeNode {
  action: NodeAction
  buyUnit: number | null
  /** Copper per output unit when crafting; null when an ingredient has no known value. */
  craftUnit: number | null
  components: readonly DecidedNode[]
}

function currencyDecisionValue(currencyId: number): number | null {
  return CURRENCY_DECISION_PRICES[currencyId] ?? null
}

function decisionValue(node: Readonly<DecidedNode>): number | null {
  if (node.kind === 'currency') return currencyDecisionValue(node.id)
  if (node.action === 'ignore') return 0
  if (node.action === 'buy') return node.buyUnit
  if (node.action === 'craft' || node.action === 'merchant') return node.craftUnit ?? node.buyUnit
  return null
}

function craftUnitPrice(node: Readonly<RecipeTreeNode>, components: readonly DecidedNode[]): number | null {
  if (!node.recipe) return null
  let total = 0
  for (const component of components) {
    const value = decisionValue(component)
    if (value === null) return null
    total += value * component.quantity
  }
  return total / node.recipe.outputCount
}

function chooseAction(
  node: Readonly<RecipeTreeNode>,
  buyUnit: number | null,
  craftUnit: number | null,
  context: Readonly<TreeContext>,
  isRoot: boolean
): NodeAction {
  const override = context.overrides[node.path]
  if (override === 'ignore' && !isRoot) return 'ignore'
  if (!node.recipe) return buyUnit === null ? 'unavailable' : 'buy'

  const craftAction: NodeAction = node.recipe.source === 'merchant' ? 'merchant' : 'craft'
  if (isRoot || override === 'craft') return craftAction
  if (buyUnit === null) return craftAction
  if (override === 'buy' || context.forceBuy.has(node.id)) return 'buy'
  if (craftUnit === null) return 'buy'
  return craftUnit < buyUnit ? craftAction : 'buy'
}

function decideTree(node: Readonly<RecipeTreeNode>, context: Readonly<TreeContext>, isRoot: boolean): DecidedNode {
  if (node.kind === 'currency') {
    return { ...node, action: 'buy', buyUnit: null, craftUnit: null, components: [] }
  }
  const components = node.components.map((component) => decideTree(component, context, false))
  const buyUnit = context.unitPrice(node.id)
  const craftUnit = craftUnitPrice(node, components)
  return { ...node, components, buyUnit, craftUnit, action: chooseAction(node, buyUnit, craftUnit, context, isRoot) }
}

export function mergeCurrencyAmounts(amounts: readonly CurrencyAmounts[]): CurrencyAmounts {
  const merged: Record<number, number> = {}
  for (const amount of amounts) {
    for (const [id, count] of Object.entries(amount)) merged[Number(id)] = (merged[Number(id)] ?? 0) + count
  }
  return merged
}

function toRecipeSummary(node: Readonly<RecipeTreeNode>): RecipeSummary | null {
  if (!node.recipe) return null
  const { key, source, outputCount, disciplines, minRating, recipeId, needsUnlock, merchantName } = node.recipe
  return { key, source, outputCount, disciplines, minRating, recipeId, needsUnlock, merchantName }
}

interface QuantityState {
  /** Owned counts still available; consumed as the walk uses them so nothing is counted twice. */
  available: Map<number, number>
  useOwnMaterials: boolean
}

function currencyNode(node: Readonly<DecidedNode>, need: number): CalculatedNode {
  const isCoin = node.id === COIN_CURRENCY_ID
  return {
    path: node.path,
    kind: 'currency',
    id: node.id,
    totalQuantity: need,
    usedOwned: 0,
    buyQuantity: 0,
    craftCount: 0,
    action: 'buy',
    canCraft: false,
    buyPriceEach: null,
    cost: isCoin ? need : 0,
    currencyCost: isCoin || need === 0 ? {} : { [node.id]: need },
    recipe: null,
    components: []
  }
}

function takeOwned(itemId: number, need: number, state: QuantityState, isRoot: boolean): number {
  if (!state.useOwnMaterials || isRoot || need === 0) return 0
  const available = state.available.get(itemId) ?? 0
  const used = Math.min(need, available)
  if (used > 0) state.available.set(itemId, available - used)
  return used
}

function quantifyTree(node: Readonly<DecidedNode>, need: number, state: QuantityState, isRoot: boolean): CalculatedNode {
  if (node.kind === 'currency') return currencyNode(node, need)

  const base = {
    path: node.path,
    kind: 'item' as const,
    id: node.id,
    totalQuantity: need,
    action: node.action,
    canCraft: node.recipe !== null,
    buyPriceEach: node.buyUnit,
    recipe: toRecipeSummary(node)
  }
  if (node.action === 'ignore') {
    const components = node.components.map((component) => quantifyTree(component, 0, state, false))
    return { ...base, usedOwned: 0, buyQuantity: 0, craftCount: 0, cost: 0, currencyCost: {}, components }
  }

  const usedOwned = takeOwned(node.id, need, state, isRoot)
  const remaining = need - usedOwned
  const isCrafted = node.action === 'craft' || node.action === 'merchant'
  const craftCount = isCrafted && node.recipe ? Math.ceil(remaining / node.recipe.outputCount) : 0
  const components = node.components.map((component) =>
    quantifyTree(component, isCrafted ? craftCount * component.quantity : 0, state, false)
  )

  if (isCrafted) {
    const cost = components.reduce((sum, component) => sum + component.cost, 0)
    const currencyCost = mergeCurrencyAmounts(components.map((component) => component.currencyCost))
    return { ...base, usedOwned, buyQuantity: 0, craftCount, cost, currencyCost, components }
  }
  const cost = node.buyUnit === null ? 0 : remaining * node.buyUnit
  return { ...base, usedOwned, buyQuantity: remaining, craftCount: 0, cost, currencyCost: {}, components }
}

/**
 * Prices one target's tree. The target itself is always crafted. Owned materials are subtracted top-down in
 * walk order, so `owned` is shared between targets: pass the same map to every call to avoid double counting.
 */
export function calculateTree(
  tree: Readonly<RecipeTreeNode>,
  context: Readonly<TreeContext>,
  owned: Map<number, number>,
  useOwnMaterials: boolean
): CalculatedNode {
  const decided = decideTree(tree, context, true)
  return quantifyTree(decided, tree.quantity, { available: owned, useOwnMaterials }, true)
}
