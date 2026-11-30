import { z } from 'zod'

export const tokenInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  permissions: z.array(z.string())
})

export const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  world: z.number().int(),
  access: z.array(z.string()),
  created: z.string()
})

export const errorBodySchema = z.object({ text: z.string() })

const itemStackSchema = z.object({ id: z.number().int(), count: z.number().int() })

/** Bank, shared inventory and bag slots are `null` when empty. */
const slotsSchema = z.array(itemStackSchema.nullable())

/** Every material storage slot is listed, including those with a count of 0. */
export const materialsSchema = z.array(itemStackSchema.extend({ category: z.number().int() }))
export const bankSchema = slotsSchema
export const sharedInventorySchema = slotsSchema

export const charactersSchema = z.array(
  z.object({
    name: z.string(),
    crafting: z.array(z.object({ discipline: z.string(), rating: z.number().int() })).default([]),
    bags: z
      .array(z.object({ inventory: slotsSchema }).nullable())
      .nullable()
      .default([]),
    /** Equipped items; precursors such as Refined Envoy armor are often worn. */
    equipment: z.array(z.object({ id: z.number().int() })).default([])
  })
)

export const walletSchema = z.array(z.object({ id: z.number().int(), value: z.number().int() }))

export const accountAchievementsSchema = z.array(
  z.object({
    id: z.number().int(),
    current: z.number().int().optional(),
    max: z.number().int().optional(),
    done: z.boolean(),
    bits: z.array(z.number().int()).optional()
  })
)

/** `level` is omitted when the mastery has not been started. */
export const accountMasteriesSchema = z.array(z.object({ id: z.number().int(), level: z.number().int().optional() }))

export const accountRecipesSchema = z.array(z.number().int())

export const legendaryArmorySchema = z.array(itemStackSchema)

const priceQuoteSchema = z.object({ unit_price: z.number().int().nonnegative() })

export const pricesSchema = z.array(z.object({ id: z.number().int(), buys: priceQuoteSchema, sells: priceQuoteSchema }))

export const materialCategoriesSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), items: z.array(z.number().int()), order: z.number().int() })
)

export const itemDetailsSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), icon: z.string().optional(), rarity: z.string().optional() })
)

export const currenciesSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().default(''),
    icon: z.string(),
    order: z.number().int()
  })
)

export type TokenInfo = z.infer<typeof tokenInfoSchema>
export type Gw2Account = z.infer<typeof accountSchema>
export type ItemStack = z.infer<typeof itemStackSchema>
export type MaterialStack = z.infer<typeof materialsSchema>[number]
export type MaterialCategory = z.infer<typeof materialCategoriesSchema>[number]
export type ItemSlots = z.infer<typeof slotsSchema>
export type Gw2Character = z.infer<typeof charactersSchema>[number]
export type WalletEntry = z.infer<typeof walletSchema>[number]
export type AccountAchievement = z.infer<typeof accountAchievementsSchema>[number]
export type AccountMastery = z.infer<typeof accountMasteriesSchema>[number]
export type ItemPrice = z.infer<typeof pricesSchema>[number]
export type ItemDetails = z.infer<typeof itemDetailsSchema>[number]
export type CurrencyDefinition = z.infer<typeof currenciesSchema>[number]
