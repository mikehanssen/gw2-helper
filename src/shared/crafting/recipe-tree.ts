// Nesting follows gw2efficiency's MIT-licensed recipe-nesting package (github.com/gw2efficiency/recipe-nesting).

import type { CraftingRecipe, RecipeSource } from '@shared/crafting/types.ts'

/** Deep enough for every legendary; stops runaway chains in malformed data. */
export const MAX_TREE_DEPTH = 12

export interface RecipeTreeNode {
  path: string
  kind: 'item' | 'currency'
  id: number
  /** Needed per craft of the parent (or the target amount for a root). */
  quantity: number
  recipe: CraftingRecipe | null
  components: readonly RecipeTreeNode[]
}

export type RecipesByOutput = ReadonlyMap<number, readonly CraftingRecipe[]>

/** Chooses which recipe makes an item; null when nothing makes it. */
export type RecipePicker = (itemId: number) => CraftingRecipe | null

const SOURCE_PREFERENCE: Readonly<Record<RecipeSource, number>> = { discipline: 0, 'mystic-forge': 1, merchant: 2 }

/** Official recipes first, then the Mystic Forge, then merchants; ties keep the shortest ingredient list. */
export function preferredRecipe(recipes: readonly CraftingRecipe[]): CraftingRecipe | null {
  const sorted = [...recipes].sort(
    (a, b) => SOURCE_PREFERENCE[a.source] - SOURCE_PREFERENCE[b.source] || a.ingredients.length - b.ingredients.length
  )
  return sorted[0] ?? null
}

/** Groups recipes by output item; `preferredRecipe` picks one per item when the tree is built. */
export function indexRecipes(recipes: readonly CraftingRecipe[]): Map<number, CraftingRecipe[]> {
  const grouped = new Map<number, CraftingRecipe[]>()
  for (const recipe of recipes) {
    grouped.set(recipe.outputItemId, [...(grouped.get(recipe.outputItemId) ?? []), recipe])
  }
  return grouped
}

function childPath(parentPath: string, kind: RecipeTreeNode['kind'], id: number): string {
  return `${parentPath}/${kind === 'currency' ? 'c' : ''}${id}`
}

function nestNode(
  kind: RecipeTreeNode['kind'],
  id: number,
  quantity: number,
  path: string,
  pickRecipe: RecipePicker,
  ancestors: ReadonlySet<number>
): RecipeTreeNode {
  const isCycle = ancestors.has(id)
  const isTooDeep = ancestors.size >= MAX_TREE_DEPTH
  const recipe = kind === 'item' && !isCycle && !isTooDeep ? pickRecipe(id) : null
  if (!recipe) return { path, kind, id, quantity, recipe: null, components: [] }

  const lineage = new Set([...ancestors, id])
  const components = recipe.ingredients.map((ingredient) => {
    const childKind = ingredient.type === 'Currency' ? 'currency' : 'item'
    return nestNode(
      childKind,
      ingredient.id,
      ingredient.count,
      childPath(path, childKind, ingredient.id),
      pickRecipe,
      lineage
    )
  })
  return { path, kind, id, quantity, recipe, components }
}

/**
 * The full recipe tree for a target. An item that is already being crafted further up the chain (Mystic Forge
 * promotions use their own output) becomes a leaf, so the tree is always finite.
 */
export function buildRecipeTree(itemId: number, amount: number, pickRecipe: RecipePicker): RecipeTreeNode {
  return nestNode('item', itemId, amount, String(itemId), pickRecipe, new Set())
}

/** Every item any recipe for the targets could use, across all alternatives, so prices can be fetched in one go. */
export function reachableItemIds(targetIds: readonly number[], recipesByOutput: RecipesByOutput): number[] {
  const seen = new Set<number>()
  const queue = [...targetIds]
  while (queue.length > 0) {
    const itemId = queue.pop() as number
    if (seen.has(itemId)) continue
    seen.add(itemId)
    for (const recipe of recipesByOutput.get(itemId) ?? []) {
      for (const ingredient of recipe.ingredients) {
        if (ingredient.type === 'Item' && !seen.has(ingredient.id)) queue.push(ingredient.id)
      }
    }
  }
  return [...seen]
}
