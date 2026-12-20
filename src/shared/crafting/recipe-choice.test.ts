import { describe, expect, it } from 'vitest'
import { buildRecipe } from '@shared/crafting/crafting-test-fixtures.ts'
import { normalizeCustomRecipes } from '@shared/crafting/custom-recipes.ts'
import { createRecipePicker } from '@shared/crafting/recipe-choice.ts'
import { buildRecipeTree, indexRecipes, preferredRecipe } from '@shared/crafting/recipe-tree.ts'

const prices = new Map([
  [10, 100],
  [11, 5],
  [12, 1000]
])
const unitPrice = (itemId: number): number | null => prices.get(itemId) ?? null

describe('createRecipePicker', () => {
  it('test_picker_severalRecipes_picksCheapest', () => {
    const expensive = buildRecipe({ key: 'a', outputItemId: 1, ingredients: [{ type: 'Item', id: 10, count: 2 }] })
    const cheap = buildRecipe({ key: 'b', outputItemId: 1, ingredients: [{ type: 'Item', id: 11, count: 10 }] })
    const pick = createRecipePicker(indexRecipes([expensive, cheap]), unitPrice)

    expect(pick(1)?.key).toBe('b')
  })

  it('test_picker_pricedForgeRecipe_winsOverCheaperMerchant', () => {
    const forge = buildRecipe({ key: 'mf', outputItemId: 1, ingredients: [{ type: 'Item', id: 12, count: 10 }] })
    const merchant = buildRecipe({
      key: 'merchant',
      outputItemId: 1,
      source: 'merchant',
      ingredients: [{ type: 'Currency', id: 29, count: 1 }]
    })
    const pick = createRecipePicker(indexRecipes([forge, merchant]), unitPrice)

    expect(pick(1)?.key).toBe('mf')
  })

  it('test_picker_unpriceableForgeRecipe_fallsBackToCheapestMerchant', () => {
    const forge = buildRecipe({ key: 'mf', outputItemId: 1, ingredients: [{ type: 'Item', id: 404, count: 1 }] })
    const karma = buildRecipe({
      key: 'karma',
      outputItemId: 1,
      source: 'merchant',
      ingredients: [{ type: 'Currency', id: 2, count: 2100 }]
    })
    const tokens = buildRecipe({
      key: 'tokens',
      outputItemId: 1,
      source: 'merchant',
      ingredients: [{ type: 'Currency', id: 29, count: 1 }]
    })
    const pick = createRecipePicker(indexRecipes([forge, tokens, karma]), unitPrice)

    expect(pick(1)?.key).toBe('karma')
  })

  it('test_picker_unpriceableRecipes_fallsBackToSourcePreference', () => {
    const merchant = buildRecipe({
      key: 'merchant',
      outputItemId: 1,
      source: 'merchant',
      ingredients: [{ type: 'Currency', id: 999, count: 1 }]
    })
    const official = buildRecipe({
      key: 'official',
      outputItemId: 1,
      source: 'discipline',
      ingredients: [{ type: 'Item', id: 404, count: 1 }]
    })
    const pick = createRecipePicker(indexRecipes([merchant, official]), unitPrice)

    expect(pick(1)?.key).toBe('official')
    expect(preferredRecipe([])).toBeNull()
  })

  it('test_picker_noRecipe_returnsNull', () => {
    expect(createRecipePicker(new Map(), unitPrice)(1)).toBeNull()
  })

  it('test_buildRecipeTree_tooDeepChain_stopsAtDepthLimit', () => {
    const chain = Array.from({ length: 20 }, (_, index) =>
      buildRecipe({ outputItemId: index + 1, ingredients: [{ type: 'Item', id: index + 2, count: 1 }] })
    )
    const tree = buildRecipeTree(1, 1, createRecipePicker(indexRecipes(chain), unitPrice))
    let depth = 0
    for (let node = tree.components[0]; node; node = node.components[0]) depth++

    expect(depth).toBe(12)
  })
})

describe('normalizeCustomRecipes', () => {
  it('test_normalize_randomOutputNominalYield_scaledAndDeduplicated', () => {
    const ingredients = [{ type: 'Item' as const, id: 19976, count: 1 }]
    const nominal = buildRecipe({ key: 'one', outputItemId: 19675, outputCount: 1, ingredients })
    const average = buildRecipe({ key: 'avg', outputItemId: 19675, outputCount: 0.31, ingredients })
    const bulk = buildRecipe({ key: 'bulk', outputItemId: 19675, outputCount: 10, ingredients })

    expect(normalizeCustomRecipes([nominal, average, bulk]).map((recipe) => [recipe.key, recipe.outputCount])).toEqual([
      ['one', 0.31],
      ['bulk', 3.1]
    ])
  })

  it('test_normalize_ordinaryRecipe_isUnchanged', () => {
    const recipe = buildRecipe({ outputItemId: 5, outputCount: 3, ingredients: [{ type: 'Item', id: 1, count: 1 }] })

    expect(normalizeCustomRecipes([recipe])).toEqual([recipe])
  })
})
