import type { LegendarySet, ProgressSnapshot, Slot, Weight } from '@shared/legendary/tracker-types.ts'
import { SLOTS } from '@shared/legendary/tracker-types.ts'

export type PieceStatus = 'in-armory' | 'ready' | 'gifts'

export interface PieceSlot {
  slot: Slot
  status: PieceStatus
  /** Parts held for this piece, out of `partsTotal`. */
  partsOwned: number
  partsTotal: number
}

/**
 * Status of the six pieces for one weight. Slot-specific parts (Arcanums, Refined Envoy pieces)
 * are matched by item; interchangeable gifts are dealt to the unfinished slots in slot order, so
 * the first pieces show as complete before later ones.
 */
export function pieceSlots(set: LegendarySet, weight: Weight, snapshot: ProgressSnapshot | null): PieceSlot[] {
  const owned = (itemId: number) => snapshot?.items[String(itemId)] ?? 0
  const inArmory = new Set(snapshot?.legendaries ?? [])
  const partsTotal = set.pieceRecipe.length
  const open = SLOTS.filter((slot) => !inArmory.has(set.pieces[weight][slot]))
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
    if (!partsBySlot.has(slot)) return { slot, status: 'in-armory', partsOwned: partsTotal, partsTotal }
    const partsOwned = partsBySlot.get(slot) ?? 0
    return { slot, status: partsOwned === partsTotal ? 'ready' : 'gifts', partsOwned, partsTotal }
  })
}
