import { countCraftedPieces, scaledTarget } from '@shared/legendary/evaluate.ts'
import type {
  LegendarySet,
  MaterialGroup,
  ProgressSnapshot,
  SetId,
  Source,
  Weight
} from '@shared/legendary/tracker-types.ts'

export interface AllocatedMaterial {
  materialId: string
  label: string
  group: MaterialGroup
  source: string
  /** Stock assigned to this set, never more than `required`. */
  owned: number
  /** Still needed for the pieces not yet crafted. */
  required: number
}

export type Allocation = Readonly<Record<SetId, readonly AllocatedMaterial[]>>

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
    count: snapshot?.items[String(source.id)] ?? 0
  }))
  const fromCurrencies = currencies.map((source) => ({
    key: `currency:${source.id}`,
    units: source.units,
    count: snapshot?.currencies[String(source.id)] ?? 0
  }))
  // Crafted intermediates first: they are already committed to this path, raw stock stays flexible.
  return [...fromItems, ...fromCurrencies].sort((a, b) => b.units - a.units)
}

/**
 * Splits owned stock of shared materials between the sets, priority set first.
 * Pools are kept per material: one Gift of Condensed Might holds Fangs *and* Scales, so it
 * must be drawable once for each of those materials, but only once across both sets.
 */
export function allocateShared(
  sets: readonly LegendarySet[],
  snapshot: ProgressSnapshot | null,
  weights: Readonly<Record<SetId, Weight>>,
  priority: SetId
): Allocation {
  const pools = new Map<string, Map<string, number>>()
  const ordered = [...sets].sort((a, b) => Number(b.id === priority) - Number(a.id === priority))
  const result: Partial<Record<SetId, AllocatedMaterial[]>> = {}

  for (const set of ordered) {
    const crafted = countCraftedPieces(set, weights[set.id], snapshot)
    result[set.id] = set.materials.map((material) => {
      const required = scaledTarget(material.check.perSet, crafted)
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

  return result as Allocation
}
