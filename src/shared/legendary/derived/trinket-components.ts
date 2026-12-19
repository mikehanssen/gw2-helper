import type { LegendaryTrinket, ProgressSnapshot, TrinketComponent } from '@shared/legendary/tracker-types.ts'
import { ownedItemCount } from '@shared/legendary/snapshot-access.ts'

export interface ComponentStatus {
  component: TrinketComponent
  isOwned: boolean
}

/** Which inputs of the final recipe are in hand; a trinket already in the armory counts every input as used. */
export function trinketComponents(trinket: LegendaryTrinket, snapshot: ProgressSnapshot | null): ComponentStatus[] {
  const isCrafted = snapshot?.legendaries.includes(trinket.itemId) ?? false
  return trinket.components.map((component) => ({
    component,
    isOwned: isCrafted || component.itemIds.some((itemId) => ownedItemCount(snapshot, itemId) > 0)
  }))
}
