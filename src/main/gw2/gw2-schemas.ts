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
  created: z.string(),
  /** Only present when the key has the `progression` permission. */
  daily_ap: z.number().int().optional(),
  monthly_ap: z.number().int().optional()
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
    bits: z.array(z.number().int()).optional(),
    /** Times a repeatable achievement was completed. */
    repeated: z.number().int().optional(),
    /** False for achievements that still need unlocking (flag `RequiresUnlock`). */
    unlocked: z.boolean().optional()
  })
)

/** `level` is omitted when the mastery has not been started. */
export const accountMasteriesSchema = z.array(z.object({ id: z.number().int(), level: z.number().int().optional() }))

export const accountRecipesSchema = z.array(z.number().int())

export const legendaryArmorySchema = z.array(itemStackSchema)

/** Every item that can be stored in the Legendary Armory and how many copies it holds. */
export const legendaryArmoryDefinitionsSchema = z.array(
  z.object({ id: z.number().int(), max_count: z.number().int().positive() })
)

const priceQuoteSchema = z.object({ unit_price: z.number().int().nonnegative() })

export const pricesSchema = z.array(z.object({ id: z.number().int(), buys: priceQuoteSchema, sells: priceQuoteSchema }))

export const materialCategoriesSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), items: z.array(z.number().int()), order: z.number().int() })
)

export const itemDetailsSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), icon: z.string().optional(), rarity: z.string().optional() })
)

/** Item details with the fields needed to group items: armor slot and weight, upgrade kind. */
export const itemSummariesSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    icon: z.string().optional(),
    type: z.string(),
    details: z.object({ type: z.string().optional(), weight_class: z.string().optional() }).optional()
  })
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

const wizardsVaultObjectiveSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  track: z.string(),
  acclaim: z.number().int(),
  progress_current: z.number().int(),
  progress_complete: z.number().int(),
  claimed: z.boolean()
})

/** Daily and weekly carry the meta reward fields; special objectives only list `objectives`. */
export const wizardsVaultProgressSchema = z.object({
  meta_progress_current: z.number().int().optional(),
  meta_progress_complete: z.number().int().optional(),
  meta_reward_astral: z.number().int().optional(),
  meta_reward_claimed: z.boolean().optional(),
  objectives: z.array(wizardsVaultObjectiveSchema)
})

/** Newer schema versions list `{ id }` objects; older ones plain IDs. */
const categoryAchievementSchema = z
  .union([z.number().int(), z.object({ id: z.number().int() })])
  .transform((entry) => (typeof entry === 'number' ? entry : entry.id))

export const achievementCategorySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  achievements: z.array(categoryAchievementSchema)
})

export const achievementCategoriesSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().default(''),
    order: z.number().int(),
    icon: z.string().optional(),
    achievements: z.array(categoryAchievementSchema)
  })
)

export const achievementGroupsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().default(''),
    order: z.number().int(),
    categories: z.array(z.number().int())
  })
)

const achievementTierSchema = z.object({ count: z.number().int(), points: z.number().int() })

/**
 * `id` is absent for Text bits; `text` only present on Text bits. A few bits are empty `{}` placeholders;
 * they must be kept because account progress refers to bits by index.
 */
const achievementBitSchema = z.object({
  type: z.string().default(''),
  id: z.number().int().optional(),
  text: z.string().optional()
})

/** Coins/Item carry `count`, Mastery carries `region`, Title only an `id`. */
const achievementRewardSchema = z.object({
  type: z.string(),
  id: z.number().int().optional(),
  count: z.number().int().optional(),
  region: z.string().optional()
})

const achievementDefinitionSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  icon: z.string().optional(),
  description: z.string().default(''),
  requirement: z.string().default(''),
  locked_text: z.string().default(''),
  flags: z.array(z.string()).default([]),
  tiers: z.array(achievementTierSchema).default([]),
  bits: z.array(achievementBitSchema).default([]),
  rewards: z.array(achievementRewardSchema).default([]),
  /** Maximum AP a repeatable achievement can award in total; -1 when uncapped. */
  point_cap: z.number().int().optional()
})

/** Lenient per entry: one malformed definition is dropped instead of failing a page of 200. */
export const achievementDefinitionsSchema = z
  .array(z.unknown())
  .transform((entries) => entries.flatMap((entry) => achievementDefinitionSchema.safeParse(entry).data ?? []))

/** /v2/raids: wings and their events (`Boss` or `Checkpoint`) in release order. */
export const raidsSchema = z.array(
  z.object({
    id: z.string(),
    wings: z.array(z.object({ id: z.string(), events: z.array(z.object({ id: z.string(), type: z.string() })) }))
  })
)

/** /v2/account/raids: IDs of the raid events cleared since weekly reset. */
export const accountRaidsSchema = z.array(z.string())

/** Shape shared by /v2/skins and /v2/minis for objective names. */
export const namedIconsSchema = z.array(z.object({ id: z.number().int(), name: z.string(), icon: z.string().optional() }))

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
export type ItemSummary = z.infer<typeof itemSummariesSchema>[number]
export type LegendaryArmoryDefinition = z.infer<typeof legendaryArmoryDefinitionsSchema>[number]
export type CurrencyDefinition = z.infer<typeof currenciesSchema>[number]
export type WizardsVaultProgress = z.infer<typeof wizardsVaultProgressSchema>
export type AchievementCategory = z.infer<typeof achievementCategorySchema>
export type AchievementDefinition = z.infer<typeof achievementDefinitionsSchema>[number]
export type AchievementCategoryDetails = z.infer<typeof achievementCategoriesSchema>[number]
export type AchievementGroup = z.infer<typeof achievementGroupsSchema>[number]
export type NamedIcon = z.infer<typeof namedIconsSchema>[number]
export type Raid = z.infer<typeof raidsSchema>[number]
