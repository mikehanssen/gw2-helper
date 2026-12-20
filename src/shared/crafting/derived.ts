import { RANDOM_OUTPUT_YIELDS } from '@shared/crafting/static-ids.ts'
import type {
  CalculatedNode,
  CraftingStep,
  RecipeSummary,
  RequiredDiscipline,
  RequiredRecipe,
  ShoppingOrder,
  ShoppingRow,
  StepIngredient,
  UsedOwnedRow
} from '@shared/crafting/types.ts'

interface VisitedNode {
  node: CalculatedNode
  depth: number
}

function flatten(trees: readonly CalculatedNode[]): VisitedNode[] {
  const visited: VisitedNode[] = []
  const visit = (node: CalculatedNode, depth: number): void => {
    visited.push({ node, depth })
    for (const component of node.components) visit(component, depth + 1)
  }
  for (const tree of trees) visit(tree, 0)
  return visited
}

function isCrafted(node: Readonly<CalculatedNode>): boolean {
  return (node.action === 'craft' || node.action === 'merchant') && node.craftCount > 0
}

function sumBy(rows: readonly VisitedNode[], pick: (node: CalculatedNode) => number): Map<number, number> {
  const totals = new Map<number, number>()
  for (const { node } of rows) {
    const value = pick(node)
    if (node.kind === 'item' && value > 0) totals.set(node.id, (totals.get(node.id) ?? 0) + value)
  }
  return totals
}

export function usedOwnedRows(trees: readonly CalculatedNode[]): UsedOwnedRow[] {
  const totals = sumBy(flatten(trees), (node) => node.usedOwned)
  return [...totals].map(([itemId, count]) => ({ itemId, count })).sort((a, b) => b.count - a.count)
}

/** Everything still to buy on the TP, plus account bound leaves (null price) that have to be farmed. */
export function shoppingRows(trees: readonly CalculatedNode[]): ShoppingRow[] {
  const visited = flatten(trees)
  const totals = sumBy(visited, (node) => node.buyQuantity)
  const priceById = new Map(visited.map(({ node }) => [node.id, node.buyPriceEach]))
  return [...totals].map(([itemId, count]) => {
    const priceEach = priceById.get(itemId) ?? null
    return { itemId, count, priceEach, total: priceEach === null ? null : priceEach * count }
  })
}

export function sortShoppingRows(
  rows: readonly ShoppingRow[],
  order: ShoppingOrder,
  nameOf: (itemId: number) => string
): ShoppingRow[] {
  const byPrice = (pick: (row: ShoppingRow) => number | null) => (a: ShoppingRow, b: ShoppingRow) =>
    (pick(b) ?? -1) - (pick(a) ?? -1)
  const comparators: Record<ShoppingOrder, (a: ShoppingRow, b: ShoppingRow) => number> = {
    total: byPrice((row) => row.total),
    each: byPrice((row) => row.priceEach),
    count: (a, b) => b.count - a.count,
    name: (a, b) => nameOf(a.itemId).localeCompare(nameOf(b.itemId))
  }
  return [...rows].sort(comparators[order])
}

function addIngredients(into: Map<string, StepIngredient>, node: Readonly<CalculatedNode>): void {
  for (const component of node.components) {
    if (component.totalQuantity === 0) continue
    const key = `${component.kind}:${component.id}`
    const existing = into.get(key)
    into.set(key, {
      kind: component.kind,
      id: component.id,
      count: (existing?.count ?? 0) + component.totalQuantity
    })
  }
}

interface StepAccumulator {
  itemId: number
  crafts: number
  depth: number
  recipe: RecipeSummary
  ingredients: Map<string, StepIngredient>
}

/** Deepest crafts first, so every step only uses things made or bought in an earlier step. */
export function craftingSteps(trees: readonly CalculatedNode[]): CraftingStep[] {
  const steps = new Map<number, StepAccumulator>()
  for (const { node, depth } of flatten(trees)) {
    if (!isCrafted(node) || !node.recipe) continue
    const step = steps.get(node.id) ?? { itemId: node.id, crafts: 0, depth, recipe: node.recipe, ingredients: new Map() }
    addIngredients(step.ingredients, node)
    steps.set(node.id, { ...step, crafts: step.crafts + node.craftCount, depth: Math.max(step.depth, depth) })
  }
  const verbOrder = (step: StepAccumulator): number => (step.recipe.source === 'merchant' ? 0 : 1)
  return [...steps.values()]
    .sort((a, b) => b.depth - a.depth || verbOrder(a) - verbOrder(b) || a.itemId - b.itemId)
    .map((step) => ({
      key: String(step.itemId),
      verb: step.recipe.source === 'merchant' ? 'buy' : 'craft',
      itemId: step.itemId,
      quantity: Math.round(step.crafts * step.recipe.outputCount),
      crafts: step.crafts,
      recipe: step.recipe,
      ingredients: [...step.ingredients.values()]
    }))
}

function disciplineCrafts(trees: readonly CalculatedNode[]): CalculatedNode[] {
  return flatten(trees)
    .map(({ node }) => node)
    .filter((node) => isCrafted(node) && node.recipe?.source === 'discipline')
}

function bestRatingOf(disciplines: readonly string[], ratings: Readonly<Record<string, number>> | null): number | null {
  if (!ratings) return null
  return Math.max(0, ...disciplines.map((discipline) => ratings[discipline] ?? 0))
}

/** The highest rating needed for each group of interchangeable disciplines. */
export function requiredDisciplines(
  trees: readonly CalculatedNode[],
  ratings: Readonly<Record<string, number>> | null
): RequiredDiscipline[] {
  const byGroup = new Map<string, RequiredDiscipline>()
  for (const node of disciplineCrafts(trees)) {
    const recipe = node.recipe as RecipeSummary
    const disciplines = [...recipe.disciplines].sort()
    const key = disciplines.join(',')
    const rating = Math.max(byGroup.get(key)?.rating ?? 0, recipe.minRating)
    const bestRating = bestRatingOf(disciplines, ratings)
    byGroup.set(key, { disciplines, rating, bestRating, isMet: bestRating === null ? null : bestRating >= rating })
  }
  return [...byGroup.values()].sort((a, b) => b.rating - a.rating)
}

/** Recipes that have to be learned from a recipe sheet; `isUnlocked` is null when the account data is unknown. */
export function requiredRecipes(
  trees: readonly CalculatedNode[],
  unlockedRecipeIds: ReadonlySet<number> | null
): RequiredRecipe[] {
  const byRecipe = new Map<number, RequiredRecipe>()
  for (const node of disciplineCrafts(trees)) {
    const recipe = node.recipe as RecipeSummary
    if (!recipe.needsUnlock || recipe.recipeId === undefined) continue
    byRecipe.set(recipe.recipeId, {
      itemId: node.id,
      recipeId: recipe.recipeId,
      disciplines: recipe.disciplines,
      minRating: recipe.minRating,
      isUnlocked: unlockedRecipeIds === null ? null : unlockedRecipeIds.has(recipe.recipeId)
    })
  }
  return [...byRecipe.values()]
}

/** Crafted items whose Mystic Forge outcome is random, so the totals are averages. */
export function randomOutputItemIds(trees: readonly CalculatedNode[]): number[] {
  const ids = new Set<number>()
  for (const { node } of flatten(trees)) {
    const isRandom = node.id in RANDOM_OUTPUT_YIELDS || !Number.isInteger(node.recipe?.outputCount ?? 1)
    if (isCrafted(node) && isRandom) ids.add(node.id)
  }
  return [...ids]
}

/** Every item ID shown anywhere in the result, so main can resolve names and icons in one go. */
export function collectIds(trees: readonly CalculatedNode[]): { itemIds: number[]; currencyIds: number[] } {
  const itemIds = new Set<number>()
  const currencyIds = new Set<number>()
  for (const { node } of flatten(trees)) (node.kind === 'item' ? itemIds : currencyIds).add(node.id)
  return { itemIds: [...itemIds], currencyIds: [...currencyIds] }
}
