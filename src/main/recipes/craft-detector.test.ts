import { describe, expect, it, vi } from 'vitest'
import type { Recipe } from '@main/gw2/gw2-schemas.ts'
import { createCraftDetector } from '@main/recipes/craft-detector.ts'

function recipe(id: number, outputItemId: number, ingredients: [number, number][], outputCount = 1): Recipe {
  return {
    id,
    output_item_id: outputItemId,
    output_item_count: outputCount,
    ingredients: ingredients.map(([itemId, count]) => ({ type: 'Item', id: itemId, count })),
    disciplines: [],
    min_rating: 0,
    flags: []
  }
}

function createDetector(recipes: readonly Recipe[], maxLookups?: number) {
  const searchRecipesByOutput = vi.fn(async (itemId: number) =>
    recipes.filter((entry) => entry.output_item_id === itemId).map((entry) => entry.id)
  )
  const getRecipes = vi.fn(async (ids: readonly number[]) => recipes.filter((entry) => ids.includes(entry.id)))
  return { detect: createCraftDetector({ gw2Client: { searchRecipesByOutput, getRecipes }, maxLookups }), searchRecipesByOutput }
}

describe('createCraftDetector', () => {
  it('test_detect_ingredientsConsumed_returnsCraft', async () => {
    const { detect } = createDetector([recipe(1, 20, [[10, 3]])])

    await expect(detect(new Map([[20, 2], [10, -6]]))).resolves.toEqual([
      { recipeId: 1, outputItemId: 20, outputCount: 1, ingredients: [{ itemId: 10, count: 3 }], count: 2 }
    ])
  })

  it('test_detect_ingredientNotConsumed_skipsRecipe', async () => {
    const { detect } = createDetector([recipe(1, 20, [[10, 3], [11, 1]])])

    await expect(detect(new Map([[20, 1], [10, -3]]))).resolves.toEqual([])
  })

  it('test_detect_sharedIngredient_isUsedOnce', async () => {
    const { detect } = createDetector([recipe(1, 20, [[10, 2]]), recipe(2, 21, [[10, 2]])])

    const crafts = await detect(new Map([[20, 1], [21, 1], [10, -2]]))

    expect(crafts.map((craft) => craft.outputItemId)).toEqual([20])
  })

  it('test_detect_nothingConsumed_skipsLookups', async () => {
    const { detect, searchRecipesByOutput } = createDetector([recipe(1, 20, [[10, 1]])])

    await expect(detect(new Map([[20, 1]]))).resolves.toEqual([])
    expect(searchRecipesByOutput).not.toHaveBeenCalled()
  })

  it('test_detect_repeatedItem_looksUpOnce', async () => {
    const { detect, searchRecipesByOutput } = createDetector([])

    await detect(new Map([[20, 1], [10, -1]]))
    await detect(new Map([[20, 2], [10, -1]]))

    expect(searchRecipesByOutput).toHaveBeenCalledTimes(1)
  })

  it('test_detect_lookupFails_returnsNoCrafts', async () => {
    const { detect, searchRecipesByOutput } = createDetector([])
    searchRecipesByOutput.mockRejectedValue(new Error('API down'))

    await expect(detect(new Map([[20, 1], [10, -1]]))).resolves.toEqual([])
  })

  it('test_detect_manyGains_looksUpOnlyTheLimit', async () => {
    const { detect, searchRecipesByOutput } = createDetector([], 2)

    await detect(new Map([[20, 5], [21, 1], [22, 3], [10, -1]]))

    expect(searchRecipesByOutput.mock.calls.map(([itemId]) => itemId)).toEqual([20, 22])
  })
})
