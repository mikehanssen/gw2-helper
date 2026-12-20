import { applyCrafts, craftsExplained } from '@shared/trading-post.ts'
import type { SessionCraft } from '@shared/trading-post.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Recipe } from '@main/gw2/gw2-schemas.ts'
import { logger } from '@main/logger.ts'

/** Each lookup is one API call (cached for the app's lifetime), so only the biggest gains are checked. */
const DEFAULT_MAX_LOOKUPS = 40
/** Lookups sent at once; the API rate-limits bursts. */
const LOOKUP_CONCURRENCY = 5

/** Recipes that explain gained items by ingredients that went down, given net item changes per ID. */
export type CraftDetector = (deltas: ReadonlyMap<number, number>) => Promise<SessionCraft[]>

interface CraftDetectorDeps {
  gw2Client: Pick<Gw2Client, 'searchRecipesByOutput' | 'getRecipes'>
  maxLookups?: number
}

function toCraft(recipe: Readonly<Recipe>): Omit<SessionCraft, 'count'> | null {
  const ingredients = recipe.ingredients
    .filter((ingredient) => ingredient.type === 'Item')
    .map((ingredient) => ({ itemId: ingredient.id, count: ingredient.count }))
  if (ingredients.length === 0) return null
  return { recipeId: recipe.id, outputItemId: recipe.output_item_id, outputCount: recipe.output_item_count, ingredients }
}

/**
 * Mystic Forge recipes aren't in the API, so those items stay "used up". Crafts are matched greedily, biggest gain
 * first, so an ingredient is never counted for two crafts. Lookup failures mean no crafts, never a failed session.
 */
export function createCraftDetector({ gw2Client, maxLookups = DEFAULT_MAX_LOOKUPS }: Readonly<CraftDetectorDeps>): CraftDetector {
  const recipesByOutput = new Map<number, Promise<Recipe[]>>()

  function recipesFor(itemId: number): Promise<Recipe[]> {
    const cached = recipesByOutput.get(itemId)
    if (cached) return cached
    const request = gw2Client
      .searchRecipesByOutput(itemId)
      .then((ids) => (ids.length === 0 ? [] : gw2Client.getRecipes(ids)))
      .catch((error: unknown) => {
        recipesByOutput.delete(itemId)
        throw error
      })
    recipesByOutput.set(itemId, request)
    return request
  }

  async function lookUp(itemIds: readonly number[]): Promise<Recipe[][]> {
    const results: Recipe[][] = []
    for (let index = 0; index < itemIds.length; index += LOOKUP_CONCURRENCY) {
      results.push(...(await Promise.all(itemIds.slice(index, index + LOOKUP_CONCURRENCY).map(recipesFor))))
    }
    return results
  }

  return async (deltas) => {
    const hasConsumed = [...deltas.values()].some((delta) => delta < 0)
    const gained = [...deltas].filter(([, delta]) => delta > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0])
    if (!hasConsumed || gained.length === 0) return []
    const candidates = gained.slice(0, maxLookups).map(([itemId]) => itemId)
    let recipes: Recipe[][]
    try {
      recipes = await lookUp(candidates)
    } catch (error) {
      logger.warn('Could not look up recipes for crafted items', error)
      return []
    }

    let remaining = new Map(deltas)
    const crafts: SessionCraft[] = []
    for (const options of recipes) {
      for (const recipe of options) {
        const craft = toCraft(recipe)
        if (!craft) continue
        const count = craftsExplained({ ...craft, count: Number.MAX_SAFE_INTEGER }, remaining)
        if (count === 0) continue
        const detected = { ...craft, count }
        crafts.push(detected)
        remaining = applyCrafts(remaining, [detected]).deltas
        break
      }
    }
    return crafts
  }
}
