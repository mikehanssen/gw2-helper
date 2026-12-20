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

/**
 * Absent and `null` both become `fallback`: character sub-objects use either for empty slots and
 * sections depending on profession, schema version and key scopes.
 */
function orDefault<T extends z.ZodType>(schema: T, fallback: z.output<T>) {
  return schema.nullish().transform((value): z.output<T> => value ?? fallback)
}

/** Keeps the entries that match and drops the rest, so one odd entry can't fail a whole response. */
function lenientArray<T extends z.ZodType>(schema: T) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((entries): z.output<T>[] =>
      (entries ?? []).flatMap((entry) => {
        const parsed = schema.safeParse(entry)
        return parsed.success ? [parsed.data] : []
      })
    )
}

/** An optional key whose `null` value is treated as absent. */
function optionalField<T extends z.ZodType>(schema: T) {
  return schema
    .nullish()
    .transform((value): z.output<T> | undefined => value ?? undefined)
    .optional()
}

const optionalInt = optionalField(z.number().int())
const optionalString = optionalField(z.string())
const intOrNull = orDefault(z.number().int().nullable(), null)
const intList = orDefault(z.array(z.number().int()), [])

/** Chosen prefix of a selectable-stats item, with the attribute values it grants. */
const itemStatsSchema = z.object({
  id: z.number().int(),
  attributes: orDefault(z.record(z.string(), z.number()), {})
})

/** Fields shared by equipped items and bag slots that carry upgrades or a transmuted skin. */
const itemInstanceFields = {
  id: z.number().int(),
  skin: optionalInt,
  upgrades: intList,
  infusions: intList,
  stats: optionalField(itemStatsSchema),
  /** Four dye IDs per piece; `null` where a dye channel is unavailable. */
  dyes: orDefault(z.array(z.number().int().nullable()), []),
  binding: optionalString
}

const bagSlotSchema = z.object({ ...itemInstanceFields, count: z.number().int(), charges: optionalInt })

/** A slot whose details don't parse still counts as its item, so inventory counts stay right. */
const bagSlotOrStackSchema = z.union([bagSlotSchema, itemStackSchema.transform((stack) => bagSlotSchema.parse(stack))])

const equipmentItemSchema = z.object({
  ...itemInstanceFields,
  slot: optionalString,
  /** `Equipped` or `Armory` (Legendary Armory items worn in a tab). */
  location: optionalString,
  /** Equipment tabs this item is used in; absent on older schema versions. */
  tabs: intList
})

const equipmentTabSchema = z.object({
  tab: z.number().int(),
  name: orDefault(z.string(), ''),
  is_active: orDefault(z.boolean(), false),
  equipment: lenientArray(equipmentItemSchema)
})

const EMPTY_SKILLS = { heal: null, utilities: [], elite: null }

const buildSkillsSchema = z.object({
  heal: intOrNull,
  utilities: orDefault(z.array(z.number().int().nullable()), []),
  elite: intOrNull
})

const buildTabSchema = z.object({
  tab: z.number().int(),
  is_active: orDefault(z.boolean(), false),
  build: z.object({
    name: orDefault(z.string(), ''),
    profession: orDefault(z.string(), ''),
    /** Lines without a specialization are `{ id: null }` or `null` itself. */
    specializations: orDefault(
      z.array(
        z
          .object({ id: intOrNull, traits: orDefault(z.array(z.number().int().nullable()), []) })
          .nullable()
          .transform((line) => line ?? { id: null, traits: [] })
      ),
      []
    ),
    skills: orDefault(buildSkillsSchema, EMPTY_SKILLS),
    aquatic_skills: orDefault(buildSkillsSchema, EMPTY_SKILLS),
    /** Revenant only: legend IDs such as `Legend2`. */
    legends: orDefault(z.array(z.string().nullable()), []),
    aquatic_legends: orDefault(z.array(z.string().nullable()), []),
    /** Ranger only; an empty pet slot is `null`. */
    pets: optionalField(
      z.object({
        terrestrial: orDefault(z.array(z.number().int().nullable()), []),
        aquatic: orDefault(z.array(z.number().int().nullable()), [])
      })
    )
  })
})

const bagSchema = z.object({
  id: orDefault(z.number().int(), 0),
  size: orDefault(z.number().int(), 0),
  inventory: orDefault(z.array(bagSlotOrStackSchema.nullable().catch(null)), [])
})

/**
 * `?ids=all` returns every sub-endpoint in one response. Tabs need the `builds` scope and bags the
 * `inventories` scope; without them those fields are simply absent, so everything defaults. Tabs and
 * equipment are parsed leniently: the inventory index and legendary tracker read this response too,
 * so an unexpected build field must not take them down.
 */
export const charactersSchema = z.array(
  z.object({
    name: z.string(),
    race: orDefault(z.string(), ''),
    gender: orDefault(z.string(), ''),
    profession: orDefault(z.string(), ''),
    level: orDefault(z.number().int(), 0),
    /** Guild ID the character represents; absent or null when representing none. */
    guild: orDefault(z.string().nullable(), null),
    /** Seconds played. */
    age: orDefault(z.number().int(), 0),
    created: orDefault(z.string(), ''),
    /** Last time the character was saved by the game, effectively the last login. */
    last_modified: orDefault(z.string(), ''),
    deaths: orDefault(z.number().int(), 0),
    title: intOrNull,
    /** Backstory answer IDs such as `7-54`. */
    backstory: orDefault(z.array(z.string()), []),
    crafting: lenientArray(
      z.object({ discipline: z.string(), rating: z.number().int(), active: orDefault(z.boolean(), true) })
    ),
    bags: z
      .array(bagSchema.nullable().catch(null))
      .nullable()
      .default([]),
    /** Equipped items; precursors such as Refined Envoy armor are often worn. */
    equipment: lenientArray(equipmentItemSchema),
    equipment_tabs: lenientArray(equipmentTabSchema),
    equipment_tabs_unlocked: orDefault(z.number().int(), 0),
    active_equipment_tab: intOrNull,
    build_tabs: lenientArray(buildTabSchema),
    build_tabs_unlocked: orDefault(z.number().int(), 0),
    active_build_tab: intOrNull
  })
)

/** /v2/characters/:id/quests: completed quest IDs; may contain duplicates (known API bug). */
export const characterQuestsSchema = z.array(z.number().int())

export const storySeasonsSchema = z.array(
  z.object({ id: z.string(), name: z.string(), order: z.number().int(), stories: z.array(z.number().int()).default([]) })
)

export const storiesSchema = z.array(
  z.object({
    id: z.number().int(),
    season: z.string(),
    name: z.string(),
    timeline: z.string().default(''),
    level: z.number().int().default(0),
    order: z.number().int().default(0),
    /** When present, only characters of these races see the story. */
    races: z.array(z.string()).optional(),
    flags: z.array(z.string()).default([])
  })
)

export const questsSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), level: z.number().int().default(0), story: z.number().int() })
)

export const backstoryAnswersSchema = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().default(''),
    /** First-person text shown in the in-game biography. */
    journal: z.string().default(''),
    question: z.number().int()
  })
)

export const backstoryQuestionsSchema = z.array(
  z.object({ id: z.number().int(), title: z.string(), order: z.number().int().default(0) })
)

export const specializationsSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    profession: z.string(),
    elite: z.boolean().default(false),
    icon: z.string().optional(),
    background: z.string().optional(),
    /** Present on elite specializations. */
    profession_icon: z.string().optional(),
    minor_traits: z.array(z.number().int()).default([]),
    /** Nine IDs: three per tier (adept, master, grandmaster) in in-game order. */
    major_traits: z.array(z.number().int()).default([])
  })
)

export const traitsSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    icon: z.string().optional(),
    description: z.string().default(''),
    tier: z.number().int().default(0),
    slot: z.string().default('')
  })
)

export const skillsSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), icon: z.string().optional(), description: z.string().default('') })
)

export const professionsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    /** Numeric ID used in build template chat links. */
    code: z.number().int().default(0),
    icon: z.string().optional(),
    icon_big: z.string().optional(),
    /** `[palette ID, skill ID]` pairs, the mapping build template chat links need. */
    skills_by_palette: z.array(z.tuple([z.number().int(), z.number().int()])).default([])
  })
)

/** Item details needed to total gear attributes: fixed prefix, armor defense and upgrade bonuses. */
export const itemAttributeDetailsSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    icon: z.string().optional(),
    rarity: z.string().optional(),
    type: z.string().default(''),
    details: z
      .object({
        type: z.string().optional(),
        defense: z.number().int().optional(),
        infix_upgrade: z
          .object({
            id: z.number().int().optional(),
            attributes: z.array(z.object({ attribute: z.string(), modifier: z.number() })).default([])
          })
          .optional()
      })
      .optional()
  })
)

export const itemStatDefinitionsSchema = z.array(z.object({ id: z.number().int(), name: z.string() }))

/** Public part of /v2/guild/:id (no key needed for name and tag). */
export const guildSchema = z.object({ id: z.string(), name: z.string(), tag: z.string() })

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

/** `unlocked` holds mastery point IDs (the `id` of an achievement's Mastery reward), not achievement IDs. */
export const accountMasteryPointsSchema = z.object({
  totals: z.array(z.object({ region: z.string(), spent: z.number().int(), earned: z.number().int() })).default([]),
  unlocked: z.array(z.number().int()).default([])
})

export const accountRecipesSchema = z.array(z.number().int())

export const accountMinisSchema = z.array(z.number().int())

export const legendaryArmorySchema = z.array(itemStackSchema)

/** Every item that can be stored in the Legendary Armory and how many copies it holds. */
export const legendaryArmoryDefinitionsSchema = z.array(
  z.object({ id: z.number().int(), max_count: z.number().int().positive() })
)

const priceQuoteSchema = z.object({ unit_price: z.number().int().nonnegative() })

export const pricesSchema = z.array(z.object({ id: z.number().int(), buys: priceQuoteSchema, sells: priceQuoteSchema }))

export const deliverySchema = z.object({
  coins: z.number().int().nonnegative(),
  items: z.array(z.object({ id: z.number().int(), count: z.number().int().positive() }))
})

/** Open orders (`current`) and filled ones (`history`, last 90 days, newest first; `purchased` set). */
export const transactionsSchema = z.array(
  z.object({
    id: z.number().int(),
    item_id: z.number().int(),
    price: z.number().int().nonnegative(),
    quantity: z.number().int().positive(),
    created: z.string(),
    purchased: z.string().optional()
  })
)

export const recipeIdsSchema = z.array(z.number().int())

export const recipesSchema = z.array(
  z.object({
    id: z.number().int(),
    output_item_id: z.number().int(),
    output_item_count: z.number().int().positive(),
    /** `type` is Item, Currency or GuildUpgrade. */
    ingredients: z.array(z.object({ type: z.string(), id: z.number().int(), count: z.number().int().positive() })),
    disciplines: z.array(z.string()).default([]),
    min_rating: z.number().int().nonnegative().default(0),
    /** `LearnedFromItem` means a recipe sheet unlocks it; `AutoLearned` comes with the discipline. */
    flags: z.array(z.string()).default([])
  })
)

export const materialCategoriesSchema = z.array(
  z.object({ id: z.number().int(), name: z.string(), items: z.array(z.number().int()), order: z.number().int() })
)

/** Display fields plus the classification the inventory cleanup needs (type, flags, vendor value). */
export const itemDetailsSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    icon: z.string().optional(),
    rarity: z.string().optional(),
    type: z.string().optional(),
    flags: z.array(z.string()).optional(),
    vendor_value: z.number().int().optional(),
    details: z.object({ type: z.string().optional() }).optional()
  })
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

/** Full /v2/minis entry; `order` is the in-game collection sort and `item_id` the item that unlocks it. */
export const miniDefinitionsSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    icon: z.string(),
    order: z.number().int(),
    item_id: z.number().int().optional()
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

/** /v2/account/worldbosses: IDs of the world bosses whose daily chest the account looted since daily reset. */
export const accountWorldBossesSchema = z.array(z.string())

/** /v2/account/mapchests: IDs of the Hero's Choice meta chests the account looted since daily reset. */
export const accountMapChestsSchema = z.array(z.string())

/** Shape shared by /v2/skins and /v2/minis for objective names. */
export const namedIconsSchema = z.array(z.object({ id: z.number().int(), name: z.string(), icon: z.string().optional() }))

export type TokenInfo = z.infer<typeof tokenInfoSchema>
export type Gw2Account = z.infer<typeof accountSchema>
export type ItemStack = z.infer<typeof itemStackSchema>
export type MaterialStack = z.infer<typeof materialsSchema>[number]
export type MaterialCategory = z.infer<typeof materialCategoriesSchema>[number]
export type ItemSlots = z.infer<typeof slotsSchema>
export type Gw2Character = z.infer<typeof charactersSchema>[number]
export type Gw2EquipmentItem = z.infer<typeof equipmentItemSchema>
export type Gw2BagSlot = z.infer<typeof bagSlotSchema>
export type Gw2BuildTab = Gw2Character['build_tabs'][number]
export type StorySeason = z.infer<typeof storySeasonsSchema>[number]
export type Story = z.infer<typeof storiesSchema>[number]
export type Quest = z.infer<typeof questsSchema>[number]
export type BackstoryAnswer = z.infer<typeof backstoryAnswersSchema>[number]
export type BackstoryQuestion = z.infer<typeof backstoryQuestionsSchema>[number]
export type Specialization = z.infer<typeof specializationsSchema>[number]
export type Trait = z.infer<typeof traitsSchema>[number]
export type Skill = z.infer<typeof skillsSchema>[number]
export type Profession = z.infer<typeof professionsSchema>[number]
export type ItemAttributeDetails = z.infer<typeof itemAttributeDetailsSchema>[number]
export type ItemStatDefinition = z.infer<typeof itemStatDefinitionsSchema>[number]
export type Guild = z.infer<typeof guildSchema>
export type WalletEntry = z.infer<typeof walletSchema>[number]
export type AccountAchievement = z.infer<typeof accountAchievementsSchema>[number]
export type AccountMastery = z.infer<typeof accountMasteriesSchema>[number]
export type AccountMasteryPoints = z.infer<typeof accountMasteryPointsSchema>
export type ItemPrice = z.infer<typeof pricesSchema>[number]
export type ItemDetails = z.infer<typeof itemDetailsSchema>[number]
export type ItemSummary = z.infer<typeof itemSummariesSchema>[number]
export type LegendaryArmoryDefinition = z.infer<typeof legendaryArmoryDefinitionsSchema>[number]
export type CurrencyDefinition = z.infer<typeof currenciesSchema>[number]
export type MiniDefinition = z.infer<typeof miniDefinitionsSchema>[number]
export type WizardsVaultProgress = z.infer<typeof wizardsVaultProgressSchema>
export type AchievementCategory = z.infer<typeof achievementCategorySchema>
export type AchievementDefinition = z.infer<typeof achievementDefinitionsSchema>[number]
export type AchievementCategoryDetails = z.infer<typeof achievementCategoriesSchema>[number]
export type AchievementGroup = z.infer<typeof achievementGroupsSchema>[number]
export type NamedIcon = z.infer<typeof namedIconsSchema>[number]
export type Raid = z.infer<typeof raidsSchema>[number]
export type Delivery = z.infer<typeof deliverySchema>
export type Transaction = z.infer<typeof transactionsSchema>[number]
export type Recipe = z.infer<typeof recipesSchema>[number]
