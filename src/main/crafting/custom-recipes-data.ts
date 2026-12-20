import { customRecipesFileSchema, normalizeCustomRecipes } from '@shared/crafting/custom-recipes.ts'
import customRecipesFile from '@shared/crafting/data/custom-recipes.json'
import type { CraftingRecipe } from '@shared/crafting/types.ts'

/** The bundled Mystic Forge and merchant recipes; validated here so a bad regeneration fails loudly at startup. */
export function loadCustomRecipes(): CraftingRecipe[] {
  return normalizeCustomRecipes(customRecipesFileSchema.parse(customRecipesFile).recipes)
}
