import { isAchievementDone, tierProgress } from '@shared/achievements.ts'
import type { Achievement, AchievementProgressEntry, CatalogIndex } from '@shared/achievements.ts'

export type DrmDragon = 'Primordus' | 'Jormag'

export interface DrmInstance {
  id: string
  /** Name as the achievements use it (the API calls Thunderhead Peaks "Thunderhead Keep"). */
  name: string
  wikiPage: string
  dragon: DrmDragon
  emergencyId: number
  topId: number
  tideTurnerId: number
  insightId: number
  /** One-off challenge achievements tied to this mission's boss or events. */
  specialIds: readonly number[]
  /** Index into Poultry Protector's bits; null when the mission has no chicken to save. */
  poultryBit: number | null
}

/** "Champions" achievement category; ids from /v2/achievements/categories/266. */
export const DRM_INSTANCES: readonly DrmInstance[] = [
  {
    id: 'metrica-province',
    name: 'Metrica Province',
    wikiPage: 'Dragon Response Mission: Metrica Province',
    dragon: 'Primordus',
    emergencyId: 5534,
    topId: 5511,
    tideTurnerId: 5709,
    insightId: 5517,
    specialIds: [],
    poultryBit: 1
  },
  {
    id: 'brisban-wildlands',
    name: 'Brisban Wildlands',
    wikiPage: 'Dragon Response Mission: Brisban Wildlands',
    dragon: 'Primordus',
    emergencyId: 5490,
    topId: 5475,
    tideTurnerId: 5698,
    insightId: 5498,
    specialIds: [],
    poultryBit: null
  },
  {
    id: 'gendarran-fields',
    name: 'Gendarran Fields',
    wikiPage: 'Dragon Response Mission: Gendarran Fields',
    dragon: 'Primordus',
    emergencyId: 5510,
    topId: 5496,
    tideTurnerId: 5700,
    insightId: 5533,
    specialIds: [5486],
    poultryBit: 5
  },
  {
    id: 'fields-of-ruin',
    name: 'Fields of Ruin',
    wikiPage: 'Dragon Response Mission: Fields of Ruin',
    dragon: 'Primordus',
    emergencyId: 5581,
    topId: 5589,
    tideTurnerId: 5693,
    insightId: 5536,
    specialIds: [5580],
    poultryBit: 3
  },
  {
    id: 'thunderhead-peaks',
    name: 'Thunderhead Keep',
    wikiPage: 'Dragon Response Mission: Thunderhead Peaks',
    dragon: 'Primordus',
    emergencyId: 5579,
    topId: 5569,
    tideTurnerId: 5703,
    insightId: 5540,
    specialIds: [],
    poultryBit: null
  },
  {
    id: 'lake-doric',
    name: 'Lake Doric',
    wikiPage: 'Dragon Response Mission: Lake Doric',
    dragon: 'Jormag',
    emergencyId: 5590,
    topId: 5555,
    tideTurnerId: 5697,
    insightId: 5504,
    specialIds: [5596],
    poultryBit: 6
  },
  {
    id: 'snowden-drifts',
    name: 'Snowden Drifts',
    wikiPage: 'Dragon Response Mission: Snowden Drifts',
    dragon: 'Jormag',
    emergencyId: 5578,
    topId: 5593,
    tideTurnerId: 5708,
    insightId: 5502,
    specialIds: [],
    poultryBit: 4
  },
  {
    id: 'caledon-forest',
    name: 'Caledon Forest',
    wikiPage: 'Dragon Response Mission: Caledon Forest',
    dragon: 'Jormag',
    emergencyId: 5650,
    topId: 5644,
    tideTurnerId: 5691,
    insightId: 5478,
    specialIds: [],
    poultryBit: 0
  },
  {
    id: 'bloodtide-coast',
    name: 'Bloodtide Coast',
    wikiPage: 'Dragon Response Mission: Bloodtide Coast',
    dragon: 'Jormag',
    emergencyId: 5642,
    topId: 5622,
    tideTurnerId: 5688,
    insightId: 5485,
    specialIds: [],
    poultryBit: 2
  },
  {
    id: 'fireheart-rise',
    name: 'Fireheart Rise',
    wikiPage: 'Dragon Response Mission: Fireheart Rise',
    dragon: 'Jormag',
    emergencyId: 5640,
    topId: 5663,
    tideTurnerId: 5704,
    insightId: 5515,
    specialIds: [5658],
    poultryBit: null
  }
]

/** Hidden achievement with one bit per mission that has imperiled poultry. */
export const POULTRY_PROTECTOR_ID = 5568
/** Initiate, Adept, Expert and Master: total missions completed (any instance). */
export const DRM_COMPLETION_IDS: readonly number[] = [5528, 5483, 5489, 5484]

export type DrmAchievementKind = 'emergency' | 'top' | 'tide-turner' | 'insight' | 'special' | 'poultry'

export interface DrmAchievementStatus {
  /** Unique within an instance; Poultry Protector shares one achievement id across instances. */
  key: string
  achievementId: number
  kind: DrmAchievementKind
  name: string
  requirement: string
  isDone: boolean
  current: number
  max: number
  /** Objectives still to do, e.g. the factions a Tide Turner still needs. */
  missing: string[]
}

export interface DrmInstanceProgress {
  instance: DrmInstance
  achievements: DrmAchievementStatus[]
  done: number
  total: number
}

export interface DrmCompletionProgress {
  current: number
  /** Count of the next unreached tier, or the final tier once all are reached. */
  target: number
  nextName: string | null
}

const KIND_LABELS: Readonly<Record<Exclude<DrmAchievementKind, 'special'>, string>> = {
  emergency: 'Emergency Dragon Responder',
  top: 'Top Dragon Responder',
  'tide-turner': 'Tide Turner',
  insight: 'Champions Insight',
  poultry: 'Poultry Protector'
}

function missingBitTexts(achievement: Readonly<Achievement>, entry: Readonly<AchievementProgressEntry> | undefined): string[] {
  if (isAchievementDone(entry)) return []
  const doneBits = new Set(entry?.bits ?? [])
  // Bits without text are factions that cannot award progress, so they are never "missing".
  return achievement.bits.flatMap((bit, index) => (bit.text && !doneBits.has(index) ? [bit.text] : []))
}

function toStatus(
  kind: DrmAchievementKind,
  achievement: Readonly<Achievement>,
  entry: Readonly<AchievementProgressEntry> | undefined
): DrmAchievementStatus {
  const { current, max } = tierProgress(achievement, entry)
  return {
    key: `${kind}-${achievement.id}`,
    achievementId: achievement.id,
    kind,
    name: kind === 'special' ? achievement.name : KIND_LABELS[kind],
    requirement: achievement.requirement,
    isDone: isAchievementDone(entry),
    current: Math.min(current, max),
    max,
    missing: kind === 'tide-turner' ? missingBitTexts(achievement, entry) : []
  }
}

function poultryStatus(
  instance: Readonly<DrmInstance>,
  index: Readonly<CatalogIndex>,
  progressById: ReadonlyMap<number, AchievementProgressEntry>
): DrmAchievementStatus | null {
  const achievement = index.achievementsById.get(POULTRY_PROTECTOR_ID)
  if (!achievement || instance.poultryBit === null) return null
  const entry = progressById.get(POULTRY_PROTECTOR_ID)
  const isDone = isAchievementDone(entry) || (entry?.bits.includes(instance.poultryBit) ?? false)
  return {
    key: `poultry-${instance.id}`,
    achievementId: POULTRY_PROTECTOR_ID,
    kind: 'poultry',
    name: KIND_LABELS.poultry,
    requirement: `Protect the imperiled poultry in ${instance.name}.`,
    isDone,
    current: isDone ? 1 : 0,
    max: 1,
    missing: []
  }
}

/** Every per-instance achievement with its status; achievements missing from the catalog are skipped. */
export function summarizeDrmInstances(
  index: Readonly<CatalogIndex>,
  progressById: ReadonlyMap<number, AchievementProgressEntry>
): DrmInstanceProgress[] {
  return DRM_INSTANCES.map((instance) => {
    const tracked: readonly [DrmAchievementKind, number][] = [
      ['emergency', instance.emergencyId],
      ['top', instance.topId],
      ['tide-turner', instance.tideTurnerId],
      ['insight', instance.insightId],
      ...instance.specialIds.map((id): [DrmAchievementKind, number] => ['special', id])
    ]
    const regular = tracked.flatMap(([kind, id]) => {
      const achievement = index.achievementsById.get(id)
      return achievement ? [toStatus(kind, achievement, progressById.get(id))] : []
    })
    const poultry = poultryStatus(instance, index, progressById)
    const achievements = poultry ? [...regular, poultry] : regular
    return {
      instance,
      achievements,
      done: achievements.filter((status) => status.isDone).length,
      total: achievements.length
    }
  })
}

/** Missions completed so far against the next Initiate/Adept/Expert/Master tier. */
export function drmCompletionProgress(
  index: Readonly<CatalogIndex>,
  progressById: ReadonlyMap<number, AchievementProgressEntry>
): DrmCompletionProgress | null {
  const tiers = DRM_COMPLETION_IDS.flatMap((id) => {
    const achievement = index.achievementsById.get(id)
    return achievement ? [{ achievement, ...tierProgress(achievement, progressById.get(id)) }] : []
  }).sort((a, b) => a.max - b.max)
  if (tiers.length === 0) return null
  // Every tier counts the same completions, so the highest reported count is the account total.
  const current = Math.max(...tiers.map((tier) => tier.current))
  const next = tiers.find((tier) => current < tier.max)
  return {
    current,
    target: next?.max ?? tiers.at(-1)?.max ?? 0,
    nextName: next?.achievement.name ?? null
  }
}
