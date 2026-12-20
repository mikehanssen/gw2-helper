import { z } from 'zod'
import type { ItemLocation } from '@shared/inventory.ts'
import type { ItemRef } from '@shared/characters.ts'

export const recipeSourceSchema = z.enum(['discipline', 'mystic-forge', 'merchant'])

export const recipeIngredientSchema = z.object({
  type: z.enum(['Item', 'Currency']),
  id: z.number().int().positive(),
  count: z.number().positive()
})

/** One way to make an item: an official discipline recipe, a Mystic Forge combination or a merchant offer. */
export const craftingRecipeSchema = z.object({
  key: z.string().min(1),
  outputItemId: z.number().int().positive(),
  /** Can be fractional: the average yield of a random Mystic Forge outcome. */
  outputCount: z.number().positive(),
  source: recipeSourceSchema,
  disciplines: z.array(z.string()).default([]),
  minRating: z.number().int().nonnegative().default(0),
  ingredients: z.array(recipeIngredientSchema).min(1),
  /** Official recipe ID, only for discipline recipes. */
  recipeId: z.number().int().positive().optional(),
  /** True when the recipe must be learned from a sheet instead of being auto-learned. */
  needsUnlock: z.boolean().default(false),
  merchantName: z.string().optional(),
  dailyCap: z.number().int().positive().optional(),
  weeklyCap: z.number().int().positive().optional()
})

export type RecipeSource = z.infer<typeof recipeSourceSchema>
export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>
export type CraftingRecipe = z.infer<typeof craftingRecipeSchema>

export const MAX_CALCULATOR_ITEMS = 20
export const MAX_CALCULATOR_AMOUNT = 10_000

export const priceSourceSchema = z.enum(['buy', 'sell'])
export const nodeOverrideSchema = z.enum(['craft', 'buy', 'ignore'])
export const shoppingOrderSchema = z.enum(['total', 'each', 'count', 'name'])

export const calculatorOptionsSchema = z.object({
  /** 'buy' = highest buy order (patient), 'sell' = lowest listing (instant). */
  priceSource: priceSourceSchema.default('buy'),
  useOwnMaterials: z.boolean().default(false),
  dailyCooldowns: z.enum(['craft', 'buy']).default('craft'),
  mysticForgePromotions: z.enum(['allow', 'disallow']).default('disallow'),
  reduceByOwned: z.boolean().default(false)
})

export const calculatorTargetSchema = z.object({
  itemId: z.number().int().positive(),
  amount: z.number().int().min(1).max(MAX_CALCULATOR_AMOUNT)
})

/** Node paths are item IDs joined by '/', starting at the target, so they stay stable when targets are reordered. */
const nodePathSchema = z.string().regex(/^[\dc/]{1,400}$/)

export const calculatorStateSchema = z.object({
  targets: z.array(calculatorTargetSchema).max(MAX_CALCULATOR_ITEMS).default([]),
  options: calculatorOptionsSchema.default(calculatorOptionsSchema.parse({})),
  overrides: z.record(nodePathSchema, nodeOverrideSchema).default({}),
  expanded: z.array(nodePathSchema).max(2000).default([]),
  checkedShopping: z.array(z.number().int().positive()).max(2000).default([]),
  checkedSteps: z.array(z.string().max(100)).max(2000).default([]),
  shoppingOrder: shoppingOrderSchema.default('total'),
  hideUnlockedRecipes: z.boolean().default(true),
  autoRefresh: z.boolean().default(false)
})

export type PriceSource = z.infer<typeof priceSourceSchema>
export type NodeOverride = z.infer<typeof nodeOverrideSchema>
export type ShoppingOrder = z.infer<typeof shoppingOrderSchema>
export type CalculatorOptions = z.infer<typeof calculatorOptionsSchema>
export type CalculatorTarget = z.infer<typeof calculatorTargetSchema>
export type CalculatorState = z.infer<typeof calculatorStateSchema>

export type NodeAction = 'craft' | 'merchant' | 'buy' | 'ignore' | 'unavailable'

/** Copper amounts per currency ID; coins (ID 1) are always folded into the gold cost instead. */
export type CurrencyAmounts = Readonly<Record<number, number>>

export interface RecipeSummary {
  key: string
  source: RecipeSource
  outputCount: number
  disciplines: readonly string[]
  minRating: number
  recipeId?: number
  needsUnlock: boolean
  merchantName?: string
}

export interface CalculatedNode {
  path: string
  kind: 'item' | 'currency'
  id: number
  /** How many this node needs in total, across all crafts of its parent. */
  totalQuantity: number
  usedOwned: number
  buyQuantity: number
  craftCount: number
  action: NodeAction
  canCraft: boolean
  /** TP unit price for the chosen price source; null when it can't be bought. */
  buyPriceEach: number | null
  /** Copper spent for this subtree. */
  cost: number
  /** Non-coin currencies spent for this subtree. */
  currencyCost: CurrencyAmounts
  recipe: RecipeSummary | null
  components: readonly CalculatedNode[]
}

export interface UsedOwnedRow {
  itemId: number
  count: number
}

export interface ShoppingRow {
  itemId: number
  count: number
  /** Null for items that can't be bought on the TP (account bound materials). */
  priceEach: number | null
  total: number | null
}

export interface StepIngredient {
  kind: 'item' | 'currency'
  id: number
  count: number
}

export interface CraftingStep {
  key: string
  verb: 'craft' | 'buy'
  itemId: number
  /** Items produced (crafts × output). */
  quantity: number
  crafts: number
  recipe: RecipeSummary
  ingredients: readonly StepIngredient[]
}

export interface RequiredDiscipline {
  disciplines: readonly string[]
  rating: number
  /** Best rating among the listed disciplines on any character; null when unknown. */
  bestRating: number | null
  isMet: boolean | null
}

export interface RequiredRecipe {
  itemId: number
  recipeId: number
  disciplines: readonly string[]
  minRating: number
  isUnlocked: boolean | null
}

export interface OwnedBreakdown {
  total: number
  locations: readonly ItemLocation[]
}

/** A currency the recipe spends, against the wallet; `owned` is null when the wallet couldn't be read. */
export interface CurrencyRequirement {
  currencyId: number
  needed: number
  owned: number | null
  missing: number
}

export interface CurrencyRef {
  id: number
  name: string
  icon: string
}

export interface CraftingResult {
  calculatedAt: string
  trees: readonly CalculatedNode[]
  totalCost: number
  currencyCost: CurrencyAmounts
  /** Copper value of currencyCost at the decision prices: the estimated opportunity cost. */
  currencyOpportunityCost: number
  /** Coins (the gold cost) and every other currency spent, compared with the wallet. */
  currencyRequirements: readonly CurrencyRequirement[]
  /** Targets lowered by "reduce amount by owned items": itemId → copies subtracted. */
  subtractedTargets: Readonly<Record<number, number>>
  usedOwned: readonly UsedOwnedRow[]
  shopping: readonly ShoppingRow[]
  steps: readonly CraftingStep[]
  requiredDisciplines: readonly RequiredDiscipline[]
  requiredRecipes: readonly RequiredRecipe[]
  randomOutputItemIds: readonly number[]
  items: Readonly<Record<number, ItemRef>>
  currencies: Readonly<Record<number, CurrencyRef>>
  owned: Readonly<Record<number, OwnedBreakdown>>
}
