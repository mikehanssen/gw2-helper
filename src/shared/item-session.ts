import { z } from 'zod'
import { idCountsSchema, itemRefSchema } from '@shared/schemas.ts'
import type { ItemRef } from '@shared/characters.ts'
import type { InventoryIndex } from '@shared/inventory.ts'

/** Count per item ID (object keys are strings in JSON). */
export const itemCountsSchema = idCountsSchema

/** Signed change per item or currency ID; only non-zero entries are stored. */
export const signedCountsSchema = z.record(z.string(), z.number().int())

/**
 * Material storage and the Trading Post apart from everything else, so deposits, listings and pick-ups show as a
 * move between parts. The Trading Post parts are empty for sessions started before they were tracked.
 */
export const itemSnapshotSchema = z.object({
  inventory: itemCountsSchema,
  materials: itemCountsSchema,
  /** Items waiting in the Trading Post delivery box. */
  delivery: itemCountsSchema.default({}),
  /** Items listed for sale on the Trading Post. */
  listings: itemCountsSchema.default({})
})

export const ITEM_SNAPSHOT_PARTS = ['inventory', 'materials', 'delivery', 'listings'] as const
export type ItemSnapshotPart = (typeof ITEM_SNAPSHOT_PARTS)[number]

export const itemChangeSchema = itemRefSchema.extend({
  before: z.number().int().nonnegative(),
  after: z.number().int().nonnegative()
})

export const itemChangesSchema = z.object({
  /** Character bags, equipped gear, bank and shared slots. */
  inventory: z.array(itemChangeSchema),
  materials: z.array(itemChangeSchema),
  delivery: z.array(itemChangeSchema).default([]),
  listings: z.array(itemChangeSchema).default([])
})

export type ItemCounts = z.infer<typeof itemCountsSchema>
export type SignedCounts = z.infer<typeof signedCountsSchema>
export type ItemSnapshot = z.infer<typeof itemSnapshotSchema>
export type ItemChange = z.infer<typeof itemChangeSchema>
export type ItemChanges = z.infer<typeof itemChangesSchema>

/** What the Trading Post holds for the account, in item counts. */
export interface TradingPostItems {
  delivery: ItemCounts
  listings: ItemCounts
}

export const NO_TRADING_POST_ITEMS: TradingPostItems = { delivery: {}, listings: {} }

export function toItemSnapshot(
  index: Readonly<InventoryIndex>,
  tradingPost: Readonly<TradingPostItems> = NO_TRADING_POST_ITEMS
): ItemSnapshot {
  const inventory: Record<string, number> = {}
  const materials: Record<string, number> = {}
  for (const entry of index.entries) {
    for (const location of entry.locations) {
      const counts = location.kind === 'materials' ? materials : inventory
      const key = String(entry.itemId)
      counts[key] = (counts[key] ?? 0) + location.count
    }
  }
  return { inventory, materials, delivery: { ...tradingPost.delivery }, listings: { ...tradingPost.listings } }
}

function changedIds(start: Readonly<ItemCounts>, end: Readonly<ItemCounts>): number[] {
  const keys = new Set([...Object.keys(start), ...Object.keys(end)])
  return [...keys].filter((key) => (start[key] ?? 0) !== (end[key] ?? 0)).map(Number)
}

/** Every item whose count changed in any part of the snapshot. */
export function changedItemIds(start: Readonly<ItemSnapshot>, end: Readonly<ItemSnapshot>): number[] {
  return [...new Set(ITEM_SNAPSHOT_PARTS.flatMap((part) => changedIds(start[part], end[part])))]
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
    materials: diffCounts(start.materials, end.materials, describe),
    delivery: diffCounts(start.delivery, end.delivery, describe),
    listings: diffCounts(start.listings, end.listings, describe)
  }
}

export function allItemChanges(changes: Readonly<ItemChanges>): ItemChange[] {
  return ITEM_SNAPSHOT_PARTS.flatMap((part) => changes[part])
}

function addInto(target: Map<number, number>, itemId: number, amount: number): void {
  const next = (target.get(itemId) ?? 0) + amount
  if (next === 0) target.delete(itemId)
  else target.set(itemId, next)
}

/** Net change per item over every part, so moves between bags, storage and the Trading Post cancel out. */
export function netItemDeltas(changes: Readonly<ItemChanges>): Map<number, number> {
  const deltas = new Map<number, number>()
  for (const change of allItemChanges(changes)) addInto(deltas, change.itemId, itemDelta(change))
  return deltas
}

function totalCounts(snapshot: Readonly<ItemSnapshot>): Map<number, number> {
  const totals = new Map<number, number>()
  for (const part of ITEM_SNAPSHOT_PARTS) {
    for (const [key, count] of Object.entries(snapshot[part])) addInto(totals, Number(key), count)
  }
  return totals
}

/** Net change per item between two snapshots (all parts together), with only the non-zero entries. */
export function diffItemTotals(start: Readonly<ItemSnapshot>, end: Readonly<ItemSnapshot>): SignedCounts {
  const deltas = totalCounts(end)
  for (const [itemId, count] of totalCounts(start)) addInto(deltas, itemId, -count)
  return Object.fromEntries([...deltas].map(([itemId, delta]) => [String(itemId), delta]))
}

/** Sums signed counts, dropping entries that net to zero. */
export function addSignedCounts(a: Readonly<SignedCounts>, b: Readonly<SignedCounts>): SignedCounts {
  const sum = new Map<number, number>()
  for (const counts of [a, b]) {
    for (const [key, amount] of Object.entries(counts)) addInto(sum, Number(key), amount)
  }
  return Object.fromEntries([...sum].map(([id, amount]) => [String(id), amount]))
}

/** Signed counts as a map keyed by numeric ID. */
export function toDeltaMap(counts: Readonly<SignedCounts>): Map<number, number> {
  return new Map(Object.entries(counts).map(([key, amount]) => [Number(key), amount]))
}
