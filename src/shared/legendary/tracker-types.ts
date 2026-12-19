import { z } from 'zod'
import { idCountsSchema } from '@shared/schemas.ts'
import { COPPER_PER_GOLD } from '@shared/wallet.ts'
import { ETA_RESOURCE_IDS } from '@shared/legendary/eta/catalog.ts'

export const ARMOR_SET_IDS = ['obsidian', 'perfected-envoy'] as const
export const TRINKET_IDS = [
  'aurora',
  'vision',
  'coalescence',
  'conflux',
  'transcendence',
  'prismatic-champions-regalia',
  'endless-summer',
  'stella-radians',
  'strife-unending'
] as const
export const MOUNT_IDS = ['siege-turtle'] as const
export const GOAL_IDS = [...ARMOR_SET_IDS, ...TRINKET_IDS, ...MOUNT_IDS] as const
export const WEIGHTS = ['light', 'medium', 'heavy'] as const
export const SLOTS = ['helm', 'shoulders', 'coat', 'gloves', 'leggings', 'boots'] as const
export const PIECES_PER_SET = SLOTS.length

export const armorSetIdSchema = z.enum(ARMOR_SET_IDS)
export const goalIdSchema = z.enum(GOAL_IDS)
export const weightSchema = z.enum(WEIGHTS)
export const slotSchema = z.enum(SLOTS)
/** Pieces the player wants from a set; at least one, each slot once. */
export const trackedSlotsSchema = z
  .array(slotSchema)
  .min(1)
  .refine((slots) => new Set(slots).size === slots.length, 'Duplicate slot.')

export type ArmorSetId = z.infer<typeof armorSetIdSchema>
export type TrinketId = (typeof TRINKET_IDS)[number]
export type MountId = (typeof MOUNT_IDS)[number]
export type GoalId = z.infer<typeof goalIdSchema>
export type Weight = z.infer<typeof weightSchema>
export type Slot = z.infer<typeof slotSchema>
export type TrackedSlots = Readonly<Record<ArmorSetId, readonly Slot[]>>

/** One unit of `id` counts as `units` of the tracked quantity (e.g. a crafted gift that consumed 50 shards). */
export interface Source {
  id: number
  units: number
}

/**
 * How a step or material is resolved against the GW2 API. Anything the API can't see is `manual`;
 * `info` is advice with nothing to complete.
 */
export type Check =
  | { kind: 'manual' }
  | { kind: 'info' }
  /** Done when every listed achievement is done; a single achievement also reports current/max. */
  | { kind: 'achievement'; ids: readonly number[] }
  /** One bit of a chain achievement whose bits complete in order, so it is also done once `current` passes it. */
  | { kind: 'achievement-bit'; id: number; bit: number }
  /** `level` is the 0-based index into /v2/masteries levels. */
  | { kind: 'mastery'; masteryId: number; level: number }
  /** Done when any listed recipe is learned. */
  | { kind: 'recipe'; ids: readonly number[] }
  /** Rating in `discipline`, or for armor in the discipline that crafts the selected weight. */
  | { kind: 'crafting'; rating: number; discipline?: string }
  /** Finished pieces (armor: of the selected weight) in the Legendary Armory. */
  | { kind: 'legendary' }
  /**
   * Owned items + wallet currencies, weighted by `units`. `perSet` is the need for the whole goal,
   * scaled down by pieces already crafted, because crafting consumes the inputs.
   */
  | { kind: 'amount'; perSet: number; items: readonly Source[]; currencies: readonly Source[] }

/** One collection item of an achievement step, tracked by its achievement bit. */
export interface SubStep {
  /** Index into the achievement's bits array. */
  bit: number
  name: string
  iconUrl: string
  /** What to do to get the item. */
  instruction: string
  tip?: string
  wikiPath?: string
}

export interface Step {
  /** Stable key, also used to persist manual completion. */
  id: string
  label: string
  detail?: string
  check: Check
  /** Path on wiki.guildwars2.com, e.g. "Gift_of_Expertise". */
  wikiPath?: string
  /** Only for single-achievement checks: one entry per achievement bit. */
  subSteps?: readonly SubStep[]
  /** How the time calculator prices the sub-steps still missing. */
  etaResource?: 'raid-collection' | 'collection-item'
  /** Collection size for steps without `subSteps`, used by the time calculator until the API reports `max`. */
  collectionSize?: number
  /** API-tracked steps the player may bypass (e.g. let Lyhr craft instead); stored with manual completions. */
  skip?: { label: string }
}

export interface Phase {
  id: string
  title: string
  steps: readonly Step[]
}

export const MATERIAL_GROUPS = ['crafting', 'map-currency', 'wallet', 'tier6'] as const
export type MaterialGroup = (typeof MATERIAL_GROUPS)[number]

export interface MaterialTarget {
  id: string
  label: string
  /** Shopping list section. */
  group: MaterialGroup
  /** Where it comes from, e.g. "Trading Post" or "Map currency". */
  source: string
  check: Extract<Check, { kind: 'amount' }>
  /** Collection bits that each use an equal share of this material; a done bit needs no more of its share. */
  consumedBy?: { achievementId: number; bits: readonly number[] }
}

export type SlotItems = Readonly<Record<Weight, Readonly<Record<Slot, number>>>>

/** One of the four inputs of a finished piece. */
export type PiecePart =
  /** Different item per slot (and weight): Arcanums, Refined Envoy precursors. */
  | { id: string; label: string; kind: 'slot-item'; itemIds: SlotItems }
  /** Interchangeable gifts; `variants` split them by the slots they fit (Magical vs Mighty Prosperity). */
  | { id: string; label: string; kind: 'gift'; variants: readonly { itemId: number; slots: readonly Slot[] }[] }

interface GoalBase {
  title: string
  /** One-line header description. */
  description: string
  summary: string
  /** Shown on goal cards, e.g. "Secrets of the Obscure". */
  expansion: string
  phases: readonly Phase[]
  materials: readonly MaterialTarget[]
}

export interface LegendarySet extends GoalBase {
  kind: 'armor'
  id: ArmorSetId
  pieces: SlotItems
  pieceRecipe: readonly PiecePart[]
}

export type TrinketType = 'accessory' | 'ring' | 'amulet'

/** One input of the final trinket recipe; any of `itemIds` counts (e.g. infused or attuned Mist Band). */
export interface TrinketComponent {
  id: string
  label: string
  itemIds: readonly number[]
}

export interface LegendaryTrinket extends GoalBase {
  kind: 'trinket'
  id: TrinketId
  itemId: number
  trinketType: TrinketType
  /** How the finished trinket is obtained; `components` is empty unless it is a Mystic Forge recipe. */
  acquisition: { kind: 'mystic-forge' } | { kind: 'achievement-reward' | 'vendor'; label: string }
  components: readonly TrinketComponent[]
}

export interface MountGoal extends GoalBase {
  kind: 'mount'
  id: MountId
  /** Achievement that grants the mount; the goal is owned once it is done. */
  unlockAchievementId: number
}

export type LegendaryGoal = LegendarySet | LegendaryTrinket | MountGoal

const countsSchema = idCountsSchema

/** Account progress reduced to the IDs the tracker uses. Record keys are numeric IDs as strings. */
export const progressSnapshotSchema = z.object({
  fetchedAt: z.string(),
  items: countsSchema,
  currencies: countsSchema,
  achievements: z.record(
    z.string(),
    z.object({
      current: z.number().int(),
      max: z.number().int(),
      done: z.boolean(),
      /** Indices of completed achievement bits (collection items). */
      bits: z.array(z.number().int())
    })
  ),
  masteries: countsSchema,
  recipes: z.array(z.number().int()),
  legendaries: z.array(z.number().int()),
  /** Highest rating per crafting discipline across all characters. */
  crafting: countsSchema,
  /** Per-endpoint outcome; a failed endpoint contributes empty data instead of failing the sync. */
  endpoints: z.record(z.string(), z.enum(['ok', 'error']))
})

export type ProgressSnapshot = z.infer<typeof progressSnapshotSchema>

export const MAX_PLAY_HOURS_PER_WEEK = 168

export const DEFAULT_ETA_SETTINGS = {
  playHoursPerWeek: 10,
  goldPerHourCopper: 20 * COPPER_PER_GOLD,
  rateOverrides: {}
}

export const etaSettingsSchema = z.object({
  playHoursPerWeek: z.number().positive().max(MAX_PLAY_HOURS_PER_WEEK),
  goldPerHourCopper: z.number().positive(),
  /** Per resource, in the resource's gate unit (per week or per hour). */
  rateOverrides: z.record(
    z.string().refine((id) => ETA_RESOURCE_IDS.has(id), 'Unknown resource.'),
    z.number().positive()
  )
})

export type EtaSettings = z.infer<typeof etaSettingsSchema>

function allSlotsTracked(): Record<ArmorSetId, Slot[]> {
  return { obsidian: [...SLOTS], 'perfected-envoy': [...SLOTS] }
}

export const trackerStateSchema = z.object({
  weights: z.record(armorSetIdSchema, weightSchema),
  /** Pieces tracked per set; the rest are left out of progress and material needs. */
  slots: z.record(armorSetIdSchema, trackedSlotsSchema).default(allSlotsTracked),
  /** Step IDs the user marked done by hand. */
  manual: z.array(z.string()),
  /** Goal that receives shared materials first. Defaults keep state files from before this field valid. */
  priority: goalIdSchema.default('perfected-envoy'),
  eta: etaSettingsSchema.default(DEFAULT_ETA_SETTINGS)
})

export type TrackerState = z.infer<typeof trackerStateSchema>

export const DEFAULT_TRACKER_STATE: TrackerState = {
  weights: { obsidian: 'heavy', 'perfected-envoy': 'heavy' },
  slots: allSlotsTracked(),
  manual: [],
  priority: 'perfected-envoy',
  eta: DEFAULT_ETA_SETTINGS
}

export { COPPER_PER_GOLD }

export const CRAFTING_DISCIPLINE_BY_WEIGHT: Readonly<Record<Weight, string>> = {
  light: 'Tailor',
  medium: 'Leatherworker',
  heavy: 'Armorsmith'
}
