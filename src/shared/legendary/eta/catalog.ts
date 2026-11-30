import { ITEM } from '@shared/legendary/gw2-ids.ts'

/**
 * How a resource's remaining amount turns into time:
 * - weeklyCap: calendar weeks, regardless of playtime (Legendary Insights, Provisioner Tokens)
 * - weeklyBoss: needs one full raid clear per reset (Envoy Armor I drops)
 * - farm: playtime at `unitsPerHour`
 * - tradable: Trading Post gold, converted to playtime via gold per hour
 * - forge: Mystic Clovers, priced by expected Mystic Forge attempts
 */
export type Gate =
  | { kind: 'weeklyCap'; perWeek: number }
  | { kind: 'weeklyBoss' }
  | { kind: 'farm'; unitsPerHour: number }
  | { kind: 'tradable'; itemId: number }
  | { kind: 'forge' }

export interface EtaResource {
  id: string
  label: string
  gate: Gate
  /** True when the default rate is a placeholder rather than a verified game limit. */
  isEstimatedDefault: boolean
}

function farm(id: string, label: string, unitsPerHour: number): EtaResource {
  return { id, label, gate: { kind: 'farm', unitsPerHour }, isEstimatedDefault: true }
}

function tradable(id: string, label: string, itemId: number): EtaResource {
  return { id, label, gate: { kind: 'tradable', itemId }, isEstimatedDefault: false }
}

/** Legendary Insight weekly maximum since the 2026-02-03 raid update (44 encounters + 28 bounties + 6 quickplay). */
export const LEGENDARY_INSIGHTS_PER_WEEK = 78

/** Mystic Forge clover recipe success rate from community drop research (wiki: ~31%). */
export const CLOVER_SUCCESS_RATE = 0.31
/** Per forge attempt: 1 Mystic Coin + 1 Ecto (tradable), 1 Obsidian Shard + 6 Philosopher's Stones (0.6 Spirit Shards). */
export const CLOVER_ATTEMPT_INPUTS = {
  tradables: [ITEM.mysticCoin, ITEM.globOfEctoplasm],
  obsidianShards: 1,
  spiritShards: 0.6
} as const

/** XP cost of each Astral Ward mastery level, up to and including Obsidian Armor Crafting (/v2/masteries). */
export const ASTRAL_WARD_LEVEL_XP: readonly number[] = [508_000, 1_016_000, 1_524_000, 2_159_000, 2_540_000]

/**
 * Every resource the estimator knows. IDs of materials match `MaterialTarget.id` in both sets,
 * which is what lets allocation, history rates and gates share one key.
 * Farm rates are placeholders; observed rates and user overrides replace them.
 */
export const ETA_RESOURCES: readonly EtaResource[] = [
  {
    id: 'legendary-insight',
    label: 'Legendary Insight',
    gate: { kind: 'weeklyCap', perWeek: LEGENDARY_INSIGHTS_PER_WEEK },
    isEstimatedDefault: false
  },
  {
    id: 'provisioner-token',
    label: 'Provisioner Token',
    gate: { kind: 'weeklyCap', perWeek: 50 },
    isEstimatedDefault: true
  },
  { id: 'mystic-clover', label: 'Mystic Clover', gate: { kind: 'forge' }, isEstimatedDefault: false },
  tradable('glob-of-ectoplasm', 'Glob of Ectoplasm', ITEM.globOfEctoplasm),
  tradable('vicious-fang', 'Vicious Fang', ITEM.viciousFang),
  tradable('armored-scale', 'Armored Scale', ITEM.armoredScale),
  tradable('vicious-claw', 'Vicious Claw', ITEM.viciousClaw),
  tradable('ancient-bone', 'Ancient Bone', ITEM.ancientBone),
  tradable('vial-of-powerful-blood', 'Vial of Powerful Blood', ITEM.vialOfPowerfulBlood),
  tradable('powerful-venom-sac', 'Powerful Venom Sac', ITEM.powerfulVenomSac),
  tradable('elaborate-totem', 'Elaborate Totem', ITEM.elaborateTotem),
  tradable('pile-of-crystalline-dust', 'Pile of Crystalline Dust', ITEM.pileOfCrystallineDust),
  farm('obsidian-shard', 'Obsidian Shard', 50),
  farm('spirit-shard', 'Spirit Shard', 10),
  farm('amalgamated-rift-essence', 'Amalgamated Rift Essence', 1),
  farm('ancient-coin', 'Ancient Coin', 100),
  farm('static-charge', 'Static Charge', 150),
  farm('pinch-of-stardust', 'Pinch of Stardust', 150),
  farm('calcified-gasp', 'Calcified Gasp', 150),
  farm('airship-part', 'Airship Part', 200),
  farm('lump-of-aurillium', 'Lump of Aurillium', 200),
  farm('ley-line-crystal', 'Ley Line Crystal', 200),
  farm('auric-ingot', 'Auric Ingot', 3),
  farm('reclaimed-metal-plate', 'Reclaimed Metal Plate', 3),
  farm('chak-egg', 'Chak Egg', 3),
  farm('mastery-xp', 'Astral Ward mastery XP', 300_000),
  farm('collection-item', 'Collection items (non-raid)', 2),
  { id: 'raid-collection', label: 'Envoy Armor I raid drops', gate: { kind: 'weeklyBoss' }, isEstimatedDefault: false }
]

/** Item IDs whose Trading Post price the estimator needs. */
export const ETA_PRICED_ITEM_IDS: readonly number[] = [
  ...new Set([
    ...ETA_RESOURCES.flatMap((resource) => (resource.gate.kind === 'tradable' ? [resource.gate.itemId] : [])),
    ...CLOVER_ATTEMPT_INPUTS.tradables
  ])
]

export const ETA_RESOURCE_IDS: ReadonlySet<string> = new Set(ETA_RESOURCES.map((resource) => resource.id))

export function findEtaResource(id: string): EtaResource | undefined {
  return ETA_RESOURCES.find((resource) => resource.id === id)
}

/** Unit of a user override for this gate, shown next to the input. */
export function rateUnit(gate: Gate): string | null {
  switch (gate.kind) {
    case 'weeklyCap':
      return 'per week'
    case 'farm':
      return 'per hour'
    default:
      return null
  }
}
