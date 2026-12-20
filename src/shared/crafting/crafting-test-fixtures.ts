import { indexRecipes } from '@shared/crafting/recipe-tree.ts'
import type { TpPrice } from '@shared/crafting/calculate.ts'
import type { CraftingRecipe } from '@shared/crafting/types.ts'

/** A cut-down Legendary Rune: Mystic Forge gifts, a random-yield clover, a merchant gift and a learned recipe. */
export const ITEM = {
  rune: 100,
  giftOfRunes: 200,
  giftOfCraftsmanship: 300,
  clover: 400,
  ecto: 500,
  coin: 600,
  crystal: 700,
  mote: 800
} as const

export const PROVISIONER_TOKEN = 29

export function buildRecipe(overrides: Partial<CraftingRecipe> & Pick<CraftingRecipe, 'outputItemId' | 'ingredients'>): CraftingRecipe {
  return {
    key: `mf:${overrides.outputItemId}`,
    outputCount: 1,
    source: 'mystic-forge',
    disciplines: [],
    minRating: 0,
    needsUnlock: false,
    ...overrides
  }
}

export const RUNE_RECIPES: readonly CraftingRecipe[] = [
  buildRecipe({
    outputItemId: ITEM.rune,
    ingredients: [
      { type: 'Item', id: ITEM.giftOfRunes, count: 1 },
      { type: 'Item', id: ITEM.giftOfCraftsmanship, count: 1 }
    ]
  }),
  buildRecipe({
    outputItemId: ITEM.giftOfRunes,
    ingredients: [
      { type: 'Item', id: ITEM.clover, count: 20 },
      { type: 'Item', id: ITEM.ecto, count: 100 },
      { type: 'Item', id: ITEM.crystal, count: 5 }
    ]
  }),
  buildRecipe({
    outputItemId: ITEM.clover,
    outputCount: 0.31,
    ingredients: [
      { type: 'Item', id: ITEM.coin, count: 1 },
      { type: 'Item', id: ITEM.ecto, count: 1 }
    ]
  }),
  buildRecipe({
    key: 'merchant:300',
    outputItemId: ITEM.giftOfCraftsmanship,
    source: 'merchant',
    merchantName: 'Faction Provisioner',
    ingredients: [{ type: 'Currency', id: PROVISIONER_TOKEN, count: 50 }]
  }),
  buildRecipe({
    key: 'recipe:9',
    outputItemId: ITEM.crystal,
    source: 'discipline',
    recipeId: 9,
    needsUnlock: true,
    disciplines: ['Tailor', 'Armorsmith'],
    minRating: 400,
    ingredients: [{ type: 'Item', id: ITEM.mote, count: 10 }]
  })
]

export const RUNE_RECIPES_BY_OUTPUT = indexRecipes(RUNE_RECIPES)

export const RUNE_PRICES: ReadonlyMap<number, TpPrice> = new Map([
  [ITEM.ecto, { buy: 1900, sell: 2000 }],
  [ITEM.coin, { buy: 19702, sell: 20500 }],
  [ITEM.crystal, { buy: 5000, sell: 5500 }],
  [ITEM.mote, { buy: 100, sell: 120 }]
])
