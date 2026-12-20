import { describe, expect, it } from 'vitest'
import { customRecipesFileSchema } from '@shared/crafting/custom-recipes.ts'
import customRecipesFile from '@shared/crafting/data/custom-recipes.json'

const LEGENDARY_RUNE = 91536
const GIFT_OF_CRAFTSMANSHIP = 77451
const PROVISIONER_TOKEN = 29

describe('generated custom recipes', () => {
  const parsed = customRecipesFileSchema.parse(customRecipesFile)

  it('test_customRecipesFile_matchesSchema', () => {
    expect(parsed.recipes.length).toBeGreaterThan(1000)
  })

  it('test_customRecipesFile_containsLegendaryRuneMysticForgeRecipe', () => {
    expect(parsed.recipes.some((recipe) => recipe.outputItemId === LEGENDARY_RUNE && recipe.source === 'mystic-forge')).toBe(true)
  })

  it('test_customRecipesFile_containsProvisionerTokenOffer', () => {
    const offer = parsed.recipes.find((recipe) => recipe.outputItemId === GIFT_OF_CRAFTSMANSHIP)

    expect(offer?.source).toBe('merchant')
    expect(offer?.ingredients).toEqual([{ type: 'Currency', id: PROVISIONER_TOKEN, count: 50 }])
  })
})
