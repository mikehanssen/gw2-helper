import { z } from 'zod'
import type { ItemRef } from '@shared/characters.ts'
import type { InventoryIndex } from '@shared/inventory.ts'

/** Count per item ID (object keys are strings in JSON). */
export const itemCountsSchema = z.record(z.string(), z.number().int().nonnegative())

/** Material storage apart from everything else, so deposits show as a move between the two. */
export const itemSnapshotSchema = z.object({
  inventory: itemCountsSchema,
  materials: itemCountsSchema
})

export const itemChangeSchema = z.object({
  itemId: z.number().int(),
  name: z.string(),
  icon: z.string().nullable(),
  rarity: z.string().nullable(),
  before: z.number().int().nonnegative(),
  after: z.number().int().nonnegative()
})

export const itemChangesSchema = z.object({
  /** Character bags, equipped gear, bank and shared slots. */
  inventory: z.array(itemChangeSchema),
  materials: z.array(itemChangeSchema)
})

export type ItemCounts = z.infer<typeof itemCountsSchema>
export type ItemSnapshot = z.infer<typeof itemSnapshotSchema>
export type ItemChange = z.infer<typeof itemChangeSchema>
export type ItemChanges = z.infer<typeof itemChangesSchema>

export function toItemSnapshot(index: Readonly<InventoryIndex>): ItemSnapshot {
  const inventory: Record<string, number> = {}
  const materials: Record<string, number> = {}
  for (const entry of index.entries) {
    for (const location of entry.locations) {
      const counts = location.kind === 'materials' ? materials : inventory
      const key = String(entry.itemId)
      counts[key] = (counts[key] ?? 0) + location.count
    }
  }
  return { inventory, materials }
}

function changedIds(start: Readonly<ItemCounts>, end: Readonly<ItemCounts>): number[] {
  const keys = new Set([...Object.keys(start), ...Object.keys(end)])
  return [...keys].filter((key) => (start[key] ?? 0) !== (end[key] ?? 0)).map(Number)
}

/** Every item whose count changed in either part of the snapshot. */
export function changedItemIds(start: Readonly<ItemSnapshot>, end: Readonly<ItemSnapshot>): number[] {
  return [...new Set([...changedIds(start.inventory, end.inventory), ...changedIds(start.materials, end.materials)])]
}

export function itemDelta(change: Readonly<ItemChange>): number {
  return change.after - change.before
}

function diffCounts(
  start: Readonly<ItemCounts>,
  end: Readonly<ItemCounts>,
  describe: (itemId: number) => ItemRef
): ItemChange[] {
  return changedIds(start, end)
    .map((itemId) => ({ ...describe(itemId), before: start[String(itemId)] ?? 0, after: end[String(itemId)] ?? 0 }))
    .sort((a, b) => itemDelta(b) - itemDelta(a) || a.name.localeCompare(b.name))
}

/** Changed items per part, biggest gains first and biggest losses last. */
export function diffItemSnapshots(
  start: Readonly<ItemSnapshot>,
  end: Readonly<ItemSnapshot>,
  describe: (itemId: number) => ItemRef
): ItemChanges {
  return {
    inventory: diffCounts(start.inventory, end.inventory, describe),
    materials: diffCounts(start.materials, end.materials, describe)
  }
}
