import { z } from 'zod'
import { fetchInBatches, withTransientRetry } from '@main/crafting/batched-fetch.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Recipe } from '@main/gw2/gw2-schemas.ts'
import { logger } from '@main/logger.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'
import type { JsonFileStore } from '@main/storage/json-file-store.ts'
import { indexRecipes } from '@shared/crafting/recipe-tree.ts'
import type { RecipesByOutput } from '@shared/crafting/recipe-tree.ts'
import { craftingRecipeSchema } from '@shared/crafting/types.ts'
import type { CraftingRecipe, RecipeIngredient } from '@shared/crafting/types.ts'

/** Recipes only change with game updates; a week keeps the first-run cost (~66 requests) rare. */
export const RECIPE_CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000

const STORE_VERSION = 1

const storedCatalogSchema = z.object({
  version: z.literal(STORE_VERSION),
  fetchedAt: z.string().nullable(),
  recipes: z.array(craftingRecipeSchema)
})

export type StoredRecipeCatalog = z.infer<typeof storedCatalogSchema>

const EMPTY_CATALOG: StoredRecipeCatalog = { version: STORE_VERSION, fetchedAt: null, recipes: [] }

export interface RecipeCatalog {
  recipesByOutput: RecipesByOutput
  /** Every item something can make, for the item search. */
  outputItemIds: readonly number[]
}

export interface RecipeCatalogService {
  load: (options?: Readonly<{ force?: boolean }>) => Promise<RecipeCatalog>
}

interface RecipeCatalogDeps {
  gw2Client: Pick<Gw2Client, 'getAllRecipeIds' | 'getRecipes'>
  store: JsonFileStore<StoredRecipeCatalog>
  /** Mystic Forge and merchant recipes from the generated data file. */
  customRecipes: readonly CraftingRecipe[]
  now?: () => Date
  sleep?: (ms: number) => Promise<void>
}

export function createFileRecipeCatalogStore(filePath: string): JsonFileStore<StoredRecipeCatalog> {
  return createJsonFileStore({ filePath, schema: storedCatalogSchema, emptyValue: EMPTY_CATALOG, label: 'Recipe catalog' })
}

function toIngredient(ingredient: Readonly<Recipe['ingredients'][number]>): RecipeIngredient | null {
  if (ingredient.type !== 'Item' && ingredient.type !== 'Currency') return null
  return { type: ingredient.type, id: ingredient.id, count: ingredient.count }
}

/** Guild hall recipes (guild upgrade ingredients) can't be made from personal materials, so they are left out. */
export function toCraftingRecipe(recipe: Readonly<Recipe>): CraftingRecipe | null {
  const ingredients = recipe.ingredients.map(toIngredient)
  if (ingredients.length === 0 || ingredients.some((ingredient) => ingredient === null)) return null
  return {
    key: `recipe:${recipe.id}`,
    outputItemId: recipe.output_item_id,
    outputCount: recipe.output_item_count,
    source: 'discipline',
    disciplines: recipe.disciplines,
    minRating: recipe.min_rating,
    ingredients: ingredients as RecipeIngredient[],
    recipeId: recipe.id,
    needsUnlock: recipe.flags.includes('LearnedFromItem')
  }
}

function isFresh(catalog: Readonly<StoredRecipeCatalog>, now: Date): boolean {
  return catalog.fetchedAt !== null && now.getTime() - Date.parse(catalog.fetchedAt) < RECIPE_CATALOG_TTL_MS
}

/**
 * Official recipes from /v2/recipes, cached on disk for a week, merged with the generated Mystic Forge and merchant
 * recipes. A failed refresh falls back to the cached copy so an outage never empties the calculator.
 */
export function createRecipeCatalog({
  gw2Client,
  store,
  customRecipes,
  now = () => new Date(),
  sleep
}: Readonly<RecipeCatalogDeps>): RecipeCatalogService {
  let current: Promise<RecipeCatalog> | null = null

  async function fetchOfficial(): Promise<CraftingRecipe[]> {
    const ids = await withTransientRetry(() => gw2Client.getAllRecipeIds(), sleep)
    const recipes = await fetchInBatches(ids, (batch) => gw2Client.getRecipes(batch), sleep)
    return recipes.map(toCraftingRecipe).filter((recipe): recipe is CraftingRecipe => recipe !== null)
  }

  async function officialRecipes(force: boolean): Promise<readonly CraftingRecipe[]> {
    return store.exclusive(async (cached, save) => {
      if (!force && isFresh(cached, now())) return cached.recipes
      try {
        const recipes = await fetchOfficial()
        await save({ version: STORE_VERSION, fetchedAt: now().toISOString(), recipes })
        return recipes
      } catch (error) {
        if (cached.recipes.length === 0) throw error
        logger.warn('Recipe catalog refresh failed; using the cached recipes', error)
        return cached.recipes
      }
    })
  }

  async function build(force: boolean): Promise<RecipeCatalog> {
    const recipesByOutput = indexRecipes([...(await officialRecipes(force)), ...customRecipes])
    return { recipesByOutput, outputItemIds: [...recipesByOutput.keys()] }
  }

  return {
    load: (options = {}) => {
      if (options.force || !current) {
        const request = build(options.force ?? false)
        current = request
        request.catch(() => {
          if (current === request) current = null
        })
      }
      return current
    }
  }
}
