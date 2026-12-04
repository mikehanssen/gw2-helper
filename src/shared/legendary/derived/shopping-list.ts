import type { Allocation, AllocatedMaterial } from '@shared/legendary/eta/allocate.ts'
import { MATERIAL_GROUPS } from '@shared/legendary/tracker-types.ts'
import type { GoalId, MaterialGroup } from '@shared/legendary/tracker-types.ts'

export type ShoppingScope = GoalId | 'all'
export type ShoppingFilter = 'missing' | 'all'

export interface ShoppingRow {
  materialId: string
  label: string
  source: string
  have: number
  need: number
  missing: number
}

export interface ShoppingGroup {
  group: MaterialGroup
  rows: readonly ShoppingRow[]
}

/** Sums each material across the selected goals. Allocation already split stock, so nothing is counted twice. */
function mergedRows(allocation: Allocation, scope: ShoppingScope): ShoppingRow[] {
  const sources: readonly (readonly AllocatedMaterial[])[] =
    scope === 'all' ? Object.values(allocation) : [allocation[scope] ?? []]
  const byId = new Map<string, ShoppingRow>()
  for (const material of sources.flat()) {
    const current = byId.get(material.materialId)
    const have = (current?.have ?? 0) + material.owned
    const need = (current?.need ?? 0) + material.required
    byId.set(material.materialId, {
      materialId: material.materialId,
      label: material.label,
      source: material.source,
      have,
      need,
      missing: need - have
    })
  }
  return [...byId.values()]
}

function groupByMaterial(allocation: Allocation): Map<string, MaterialGroup> {
  return new Map(Object.values(allocation).flat().map((material) => [material.materialId, material.group]))
}

export function shoppingList(allocation: Allocation, scope: ShoppingScope, filter: ShoppingFilter): ShoppingGroup[] {
  const groups = groupByMaterial(allocation)
  const rows = mergedRows(allocation, scope).filter((row) => row.need > 0 && (filter === 'all' || row.missing > 0))
  return MATERIAL_GROUPS.map((group) => ({ group, rows: rows.filter((row) => groups.get(row.materialId) === group) }))
    .filter((entry) => entry.rows.length > 0)
}

/** Largest absolute shortfalls across every goal. */
export function biggestGaps(allocation: Allocation, limit: number): ShoppingRow[] {
  return mergedRows(allocation, 'all')
    .filter((row) => row.missing > 0)
    .sort((a, b) => b.missing - a.missing)
    .slice(0, limit)
}
