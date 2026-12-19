import type { LegendarySet, ProgressSnapshot, Slot, Weight } from '@shared/legendary/tracker-types.ts'
import { SLOTS } from '@shared/legendary/tracker-types.ts'
import { ownedItemCount } from '@shared/legendary/snapshot-access.ts'

export type PieceStatus = 'in-armory' | 'ready' | 'gifts' | 'untracked'

export interface PieceSlot {
  slot: Slot
  status: PieceStatus
  /** The player wants this piece; untracked pieces get no gifts dealt and add no material needs. */
  isTracked: boolean
  /** Parts held for this piece, out of `partsTotal`. */
  partsOwned: number
  partsTotal: number
}

/**
 * Status of the six pieces for one weight. Slot-specific parts (Arcanums, Refined Envoy pieces)
 * are matched by item; interchangeable gifts are dealt to the unfinished tracked slots in slot
 * order, so the first pieces show as complete before later ones.
 */
export function pieceSlots(
  set: LegendarySet,
  weight: Weight,
  snapshot: ProgressSnapshot | null,
  tracked: readonly Slot[] = SLOTS
): PieceSlot[] {
  const owned = (itemId: number) => ownedItemCount(snapshot, itemId)
  const inArmory = new Set(snapshot?.legendaries ?? [])
  const partsTotal = set.pieceRecipe.length
  const isCrafted = (slot: Slot) => inArmory.has(set.pieces[weight][slot])
  const open = SLOTS.filter((slot) => tracked.includes(slot) && !isCrafted(slot))
  const partsBySlot = new Map<Slot, number>(open.map((slot) => [slot, 0]))

  for (const part of set.pieceRecipe) {
    if (part.kind === 'slot-item') {
      for (const slot of open) {
        if (owned(part.itemIds[weight][slot]) > 0) partsBySlot.set(slot, (partsBySlot.get(slot) ?? 0) + 1)
      }
      continue
    }
    for (const variant of part.variants) {
      let pool = owned(variant.itemId)
      for (const slot of open) {
        if (pool === 0) break
        if (!variant.slots.includes(slot)) continue
        partsBySlot.set(slot, (partsBySlot.get(slot) ?? 0) + 1)
        pool -= 1
      }
    }
  }

  return SLOTS.map((slot) => {
    const isTracked = tracked.includes(slot)
    if (isCrafted(slot)) return { slot, status: 'in-armory', isTracked, partsOwned: partsTotal, partsTotal }
    if (!isTracked) return { slot, status: 'untracked', isTracked, partsOwned: 0, partsTotal }
    const partsOwned = partsBySlot.get(slot) ?? 0
    return { slot, status: partsOwned === partsTotal ? 'ready' : 'gifts', isTracked, partsOwned, partsTotal }
  })
}
