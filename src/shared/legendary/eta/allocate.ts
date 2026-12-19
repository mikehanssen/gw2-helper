import { isAchievementBitDone, remainingNeed } from '@shared/legendary/evaluate.ts'
import { ownedItemCount } from '@shared/legendary/snapshot-access.ts'
import type {
  ArmorSetId,
  GoalId,
  LegendaryGoal,
  MaterialGroup,
  MaterialTarget,
  ProgressSnapshot,
  Source,
  TrackedSlots,
  Weight
} from '@shared/legendary/tracker-types.ts'

export interface AllocatedMaterial {
  materialId: string
  label: string
  group: MaterialGroup
  source: string
  /** Stock assigned to this goal, never more than `required`. */
  owned: number
  /** Still needed for the tracked pieces not yet crafted. */
  required: number
}

export type Allocation = Readonly<Partial<Record<GoalId, readonly AllocatedMaterial[]>>>

interface KeyedSource {
  key: string
  units: number
  count: number
}

function keyedSources(
  items: readonly Source[],
  currencies: readonly Source[],
  snapshot: ProgressSnapshot | null
): KeyedSource[] {
  const fromItems = items.map((source) => ({
    key: `item:${source.id}`,
    units: source.units,
    count: ownedItemCount(snapshot, source.id)
  }))
  const fromCurrencies = currencies.map((source) => ({
    key: `currency:${source.id}`,
    units: source.units,
    count: snapshot?.currencies[String(source.id)] ?? 0
  }))
  // Crafted intermediates first: they are already committed to this path, raw stock stays flexible.
  return [...fromItems, ...fromCurrencies].sort((a, b) => b.units - a.units)
}

/** Share of the need left once the collection bits that use the material are partly done. */
function openShare(material: Readonly<MaterialTarget>, snapshot: ProgressSnapshot | null): number {
  if (!material.consumedBy) return 1
  const { achievementId, bits } = material.consumedBy
  const openBits = bits.filter((bit) => !isAchievementBitDone(achievementId, bit, snapshot)).length
  return openBits / bits.length
}

/**
 * Splits owned stock of shared materials between the goals: priority goal first, then the given order.
 * Pools are kept per material: one Gift of Condensed Might holds Fangs *and* Scales, so it
 * must be drawable once for each of those materials, but only once across all goals.
 */
export function allocateShared(
  goals: readonly LegendaryGoal[],
  snapshot: ProgressSnapshot | null,
  weights: Readonly<Record<ArmorSetId, Weight>>,
  priority: GoalId,
  slots?: TrackedSlots
): Allocation {
  const pools = new Map<string, Map<string, number>>()
  const ordered = [...goals].sort((a, b) => Number(b.id === priority) - Number(a.id === priority))
  const result: Partial<Record<GoalId, AllocatedMaterial[]>> = {}

  for (const goal of ordered) {
    const weight = goal.kind === 'armor' ? weights[goal.id] : undefined
    const goalSlots = goal.kind === 'armor' ? slots?.[goal.id] : undefined
    result[goal.id] = goal.materials.map((material) => {
      const required = Math.ceil(
        remainingNeed(material.check.perSet, goal, weight, snapshot, goalSlots) * openShare(material, snapshot)
      )
      const pool = pools.get(material.id) ?? new Map<string, number>()
      pools.set(material.id, pool)

      let stillNeeded = required
      for (const source of keyedSources(material.check.items, material.check.currencies, snapshot)) {
        if (stillNeeded <= 0) break
        const available = pool.get(source.key) ?? source.count
        const taken = Math.min(available, Math.ceil(stillNeeded / source.units))
        pool.set(source.key, available - taken)
        stillNeeded -= taken * source.units
      }

      return {
        materialId: material.id,
        label: material.label,
        group: material.group,
        source: material.source,
        owned: Math.min(required, required - stillNeeded),
        required
      }
    })
  }

  return result
}

/** Gives every goal the full owned stock, as if it were the only goal; shared stock is counted once per goal. */
export function allocateEach(
  goals: readonly LegendaryGoal[],
  snapshot: ProgressSnapshot | null,
  weights: Readonly<Record<ArmorSetId, Weight>>,
  slots?: TrackedSlots
): Allocation {
  return Object.fromEntries(
    goals.map((goal) => [goal.id, allocateShared([goal], snapshot, weights, goal.id, slots)[goal.id] ?? []])
  )
}
