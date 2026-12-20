import { describe, expect, it, vi } from 'vitest'
import { buildApiRecipe, buildMemoryStore, emptyCatalogStore } from '@main/crafting/crafting-main-test-fixtures.ts'
import { RECIPE_CATALOG_TTL_MS, createRecipeCatalog, toCraftingRecipe } from '@main/crafting/recipe-catalog.ts'
import type { StoredRecipeCatalog } from '@main/crafting/recipe-catalog.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'
import type { CraftingRecipe } from '@shared/crafting/types.ts'

const NOW = new Date('2026-12-20T12:00:00Z')

const FORGE_RECIPE: CraftingRecipe = {
  key: 'mf:Gift',
  outputItemId: 99,
  outputCount: 1,
  source: 'mystic-forge',
  disciplines: [],
  minRating: 0,
  needsUnlock: false,
  ingredients: [{ type: 'Item', id: 10, count: 1 }]
}

function buildClient(recipes = [buildApiRecipe()]) {
  const getAllRecipeIds = vi.fn(async () => recipes.map((recipe) => recipe.id))
  const getRecipes = vi.fn(async () => recipes)
  return { client: buildGw2Client({ getAllRecipeIds, getRecipes }), getAllRecipeIds, getRecipes }
}

describe('toCraftingRecipe', () => {
  it('test_toCraftingRecipe_learnedFromItem_needsUnlock', () => {
    const recipe = toCraftingRecipe(buildApiRecipe({ id: 7, flags: ['LearnedFromItem'] }))

    expect(recipe).toMatchObject({ key: 'recipe:7', source: 'discipline', recipeId: 7, needsUnlock: true, minRating: 400 })
  })

  it('test_toCraftingRecipe_guildUpgradeIngredient_isDropped', () => {
    const recipe = buildApiRecipe({ ingredients: [{ type: 'GuildUpgrade', id: 5, count: 1 }] })

    expect(toCraftingRecipe(recipe)).toBeNull()
  })
})

describe('createRecipeCatalog', () => {
  it('test_load_emptyCache_fetchesSavesAndMergesCustomRecipes', async () => {
    const { client } = buildClient()
    const store = emptyCatalogStore()
    const catalog = createRecipeCatalog({ gw2Client: client, store, customRecipes: [FORGE_RECIPE], now: () => NOW })

    const { recipesByOutput, outputItemIds } = await catalog.load()

    expect(recipesByOutput.get(10)?.[0]?.key).toBe('recipe:1')
    expect(recipesByOutput.get(99)?.[0]?.key).toBe('mf:Gift')
    expect(outputItemIds).toEqual([10, 99])
    expect(store.current().fetchedAt).toBe(NOW.toISOString())
  })

  it('test_load_freshCache_skipsApi', async () => {
    const { client, getRecipes } = buildClient()
    const cached = toCraftingRecipe(buildApiRecipe()) as CraftingRecipe
    const store = buildMemoryStore<StoredRecipeCatalog>({ version: 1, fetchedAt: NOW.toISOString(), recipes: [cached] })

    await createRecipeCatalog({ gw2Client: client, store, customRecipes: [], now: () => NOW }).load()

    expect(getRecipes).not.toHaveBeenCalled()
  })

  it('test_load_staleCacheAndApiDown_fallsBackToCache', async () => {
    const getAllRecipeIds = vi.fn(async () => {
      throw new Error('offline')
    })
    const cached = toCraftingRecipe(buildApiRecipe()) as CraftingRecipe
    const fetchedAt = new Date(NOW.getTime() - RECIPE_CATALOG_TTL_MS - 1).toISOString()
    const store = buildMemoryStore<StoredRecipeCatalog>({ version: 1, fetchedAt, recipes: [cached] })
    const catalog = createRecipeCatalog({
      gw2Client: buildGw2Client({ getAllRecipeIds }),
      store,
      customRecipes: [],
      now: () => NOW,
      sleep: async () => undefined
    })

    const { recipesByOutput } = await catalog.load()

    expect(getAllRecipeIds).toHaveBeenCalledOnce()
    expect(recipesByOutput.get(10)).toHaveLength(1)
  })

  it('test_load_emptyCacheAndApiDown_rejectsAndRetriesNextTime', async () => {
    const getAllRecipeIds = vi.fn(async (): Promise<number[]> => {
      throw new Error('offline')
    })
    const catalog = createRecipeCatalog({
      gw2Client: buildGw2Client({ getAllRecipeIds }),
      store: emptyCatalogStore(),
      customRecipes: [],
      now: () => NOW
    })

    await expect(catalog.load()).rejects.toThrow('offline')
    await expect(catalog.load()).rejects.toThrow('offline')
    expect(getAllRecipeIds).toHaveBeenCalledTimes(2)
  })

  it('test_load_concurrentCalls_shareOneRequest', async () => {
    const { client, getAllRecipeIds } = buildClient()
    const catalog = createRecipeCatalog({ gw2Client: client, store: emptyCatalogStore(), customRecipes: [], now: () => NOW })

    await Promise.all([catalog.load(), catalog.load()])

    expect(getAllRecipeIds).toHaveBeenCalledOnce()
  })
})
