/** Every level-80 character starts with these before gear. */
const BASE_PRIMARY_ATTRIBUTE = 1000
const BASE_CRIT_CHANCE_PERCENT = 5
const PRECISION_PER_CRIT_PERCENT = 21
const BASE_CRIT_DAMAGE_PERCENT = 150
/** Ferocity, Expertise and Concentration all convert at 15 points per 1%. */
const POINTS_PER_PERCENT = 15
const HEALTH_PER_VITALITY = 10

/** Level-80 base health by profession health tier. */
const BASE_HEALTH_BY_PROFESSION: Readonly<Record<string, number>> = {
  Warrior: 9212,
  Necromancer: 9212,
  Revenant: 5922,
  Engineer: 5922,
  Ranger: 5922,
  Mesmer: 5922,
  Guardian: 1645,
  Thief: 1645,
  Elementalist: 1645
}

/** Attribute keys as the API spells them (`CritDamage` is Ferocity, `ConditionDuration` is Expertise). */
export const ATTRIBUTE_KEYS = [
  'Power',
  'Precision',
  'Toughness',
  'Vitality',
  'CritDamage',
  'ConditionDamage',
  'ConditionDuration',
  'Healing',
  'BoonDuration',
  'AgonyResistance'
] as const
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number]

export const ATTRIBUTE_LABELS: Readonly<Record<AttributeKey, string>> = {
  Power: 'Power',
  Precision: 'Precision',
  Toughness: 'Toughness',
  Vitality: 'Vitality',
  CritDamage: 'Ferocity',
  ConditionDamage: 'Condition Damage',
  ConditionDuration: 'Expertise',
  Healing: 'Healing Power',
  BoonDuration: 'Concentration',
  AgonyResistance: 'Agony Resistance'
}

/** Slots whose stats apply on land with weapon set A drawn; the rest would double count. */
export const TERRESTRIAL_STAT_SLOTS: ReadonlySet<string> = new Set([
  'Helm',
  'Shoulders',
  'Coat',
  'Gloves',
  'Leggings',
  'Boots',
  'WeaponA1',
  'WeaponA2',
  'Backpack',
  'Accessory1',
  'Accessory2',
  'Amulet',
  'Ring1',
  'Ring2'
])

/** One equipped piece's contribution: its own attributes plus slotted jewels/infusions, and armor defense. */
export interface GearPieceAttributes {
  slot: string
  attributes: Readonly<Partial<Record<string, number>>>
  defense: number
}

export interface GearAttributes {
  attributes: Record<AttributeKey, number>
  armor: number
  /** Null when the profession's health tier is unknown. */
  health: number | null
  critChancePercent: number
  critDamagePercent: number
  conditionDurationPercent: number
  boonDurationPercent: number
}

function isAttributeKey(key: string): key is AttributeKey {
  return (ATTRIBUTE_KEYS as readonly string[]).includes(key)
}

function baseAttributes(): Record<AttributeKey, number> {
  return {
    Power: BASE_PRIMARY_ATTRIBUTE,
    Precision: BASE_PRIMARY_ATTRIBUTE,
    Toughness: BASE_PRIMARY_ATTRIBUTE,
    Vitality: BASE_PRIMARY_ATTRIBUTE,
    CritDamage: 0,
    ConditionDamage: 0,
    ConditionDuration: 0,
    Healing: 0,
    BoonDuration: 0,
    AgonyResistance: 0
  }
}

/**
 * Base stats plus gear, jewels and infusions only. Traits, rune set bonuses, sigils, food and boons
 * are not included, so in-game values are usually higher.
 */
export function calculateGearAttributes(
  pieces: readonly GearPieceAttributes[],
  profession: string
): GearAttributes {
  const counted = pieces.filter((piece) => TERRESTRIAL_STAT_SLOTS.has(piece.slot))
  const attributes = baseAttributes()
  for (const piece of counted) {
    for (const [key, value] of Object.entries(piece.attributes)) {
      if (isAttributeKey(key) && value !== undefined) attributes[key] += value
    }
  }
  const baseHealth = BASE_HEALTH_BY_PROFESSION[profession]
  return {
    attributes,
    armor: attributes.Toughness + counted.reduce((sum, piece) => sum + piece.defense, 0),
    health: baseHealth === undefined ? null : baseHealth + attributes.Vitality * HEALTH_PER_VITALITY,
    critChancePercent:
      BASE_CRIT_CHANCE_PERCENT + (attributes.Precision - BASE_PRIMARY_ATTRIBUTE) / PRECISION_PER_CRIT_PERCENT,
    critDamagePercent: BASE_CRIT_DAMAGE_PERCENT + attributes.CritDamage / POINTS_PER_PERCENT,
    conditionDurationPercent: attributes.ConditionDuration / POINTS_PER_PERCENT,
    boonDurationPercent: attributes.BoonDuration / POINTS_PER_PERCENT
  }
}

/** Adds attribute maps without mutating either. */
export function sumAttributes(
  ...maps: readonly Readonly<Partial<Record<string, number>>>[]
): Partial<Record<string, number>> {
  const total: Partial<Record<string, number>> = {}
  for (const map of maps) {
    for (const [key, value] of Object.entries(map)) {
      if (value !== undefined) total[key] = (total[key] ?? 0) + value
    }
  }
  return total
}
