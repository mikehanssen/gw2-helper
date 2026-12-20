import { preferredRecipe } from '@shared/crafting/recipe-tree.ts'
import type { RecipePicker, RecipesByOutput } from '@shared/crafting/recipe-tree.ts'
import { CURRENCY_DECISION_PRICES } from '@shared/crafting/static-ids.ts'
import type { CraftingRecipe } from '@shared/crafting/types.ts'

/**
 * Picks the recipe for each item when it has several (Mystic Clover has three, many items have both a Mystic Forge
 * recipe and merchant offers). Every item is valued once as the cheaper of buying and its best
 * recipe; an item already being valued up the chain counts at its TP price so cycles end. Falls back to the source
 * preference when no recipe can be priced.
 */
export function createRecipePicker(
  recipesByOutput: RecipesByOutput,
  unitPrice: (itemId: number) => number | null
): RecipePicker {
  const values = new Map<number, number | null>()
  const choices = new Map<number, CraftingRecipe | null>()

  function recipeCost(recipe: Readonly<CraftingRecipe>, visiting: ReadonlySet<number>): number | null {
    let total = 0
    for (const ingredient of recipe.ingredients) {
      const value =
        ingredient.type === 'Currency'
          ? (CURRENCY_DECISION_PRICES[ingredient.id] ?? null)
          : itemValue(ingredient.id, visiting)
      if (value === null) return null
      total += value * ingredient.count
    }
    return total / recipe.outputCount
  }

  function cheapestOf(
    recipes: readonly CraftingRecipe[],
    visiting: ReadonlySet<number>
  ): { recipe: CraftingRecipe; cost: number } | null {
    let best: { recipe: CraftingRecipe; cost: number } | null = null
    for (const recipe of recipes) {
      const cost = recipeCost(recipe, visiting)
      if (cost !== null && (best === null || cost < best.cost)) best = { recipe, cost }
    }
    return best
  }

  /**
   * Crafting and the Mystic Forge win whenever they can be priced; merchants only fill in for items nothing else makes
   * (Gift of Craftsmanship) or whose recipes can't be priced (Obsidian Shard). Otherwise a cheap-looking currency
   * offer would replace a normal recipe with one that needs currency the player may not have.
   */
  function cheapestRecipe(
    itemId: number,
    visiting: ReadonlySet<number>
  ): { recipe: CraftingRecipe | null; cost: number | null } {
    const recipes = recipesByOutput.get(itemId) ?? []
    const crafted = recipes.filter((recipe) => recipe.source !== 'merchant')
    const merchant = recipes.filter((recipe) => recipe.source === 'merchant')
    const best = cheapestOf(crafted, visiting) ?? cheapestOf(merchant, visiting)
    return best ?? { recipe: preferredRecipe(recipes), cost: null }
  }

  function itemValue(itemId: number, visiting: ReadonlySet<number>): number | null {
    if (values.has(itemId)) return values.get(itemId) ?? null
    const buy = unitPrice(itemId)
    if (visiting.has(itemId)) return buy
    const { recipe, cost } = cheapestRecipe(itemId, new Set([...visiting, itemId]))
    const value = cost === null ? buy : buy === null ? cost : Math.min(buy, cost)
    // Cached even when a cycle was cut higher up: that only affects self-referencing promotions, and without the
    // cache deep legendary trees would be re-priced exponentially often.
    values.set(itemId, value)
    choices.set(itemId, recipe)
    return value
  }

  return (itemId) => {
    if (!choices.has(itemId)) {
      const { recipe } = cheapestRecipe(itemId, new Set([itemId]))
      choices.set(itemId, recipe)
    }
    return choices.get(itemId) ?? null
  }
}
