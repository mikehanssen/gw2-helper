import { z } from 'zod'
import { RANDOM_OUTPUT_YIELDS } from '@shared/crafting/static-ids.ts'
import { craftingRecipeSchema } from '@shared/crafting/types.ts'
import type { CraftingRecipe } from '@shared/crafting/types.ts'

/** The shape `scripts/generate-custom-recipes.mts` writes. */
export const customRecipesFileSchema = z.object({
  generatedAt: z.string(),
  source: z.string(),
  recipes: z.array(craftingRecipeSchema)
})

function signature(recipe: Readonly<CraftingRecipe>): string {
  return JSON.stringify([recipe.outputItemId, recipe.outputCount, recipe.ingredients])
}

/**
 * The wiki lists random Mystic Forge outcomes with a nominal yield of 1 (or 10 for the bulk recipe); those are
 * scaled to the average yield. Recipes that become identical afterwards are kept once.
 */
export function normalizeCustomRecipes(recipes: readonly CraftingRecipe[]): CraftingRecipe[] {
  const seen = new Set<string>()
  const normalized: CraftingRecipe[] = []
  for (const recipe of recipes) {
    const averageYield = RANDOM_OUTPUT_YIELDS[recipe.outputItemId]
    const isNominal = recipe.source === 'mystic-forge' && Number.isInteger(recipe.outputCount)
    const fixed = averageYield && isNominal ? { ...recipe, outputCount: recipe.outputCount * averageYield } : recipe
    const key = signature(fixed)
    if (seen.has(key)) continue
    seen.add(key)
    normalized.push(fixed)
  }
  return normalized
}
