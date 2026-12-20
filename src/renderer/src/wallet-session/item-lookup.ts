import type { ItemRef } from '@shared/characters.ts'
import { allItemChanges } from '@shared/item-session.ts'
import type { SessionDetails } from '@shared/wallet-session.ts'

export type ItemLookup = (itemId: number) => ItemRef

/** Names and icons for every item a session mentions, from its item changes and stored references. */
export function createItemLookup(session: Readonly<Pick<SessionDetails, 'itemChanges' | 'itemRefs'>>): ItemLookup {
  const refs = new Map<number, ItemRef>()
  for (const ref of [...(session.itemChanges ? allItemChanges(session.itemChanges) : []), ...session.itemRefs]) {
    if (!refs.has(ref.itemId)) refs.set(ref.itemId, { itemId: ref.itemId, name: ref.name, icon: ref.icon, rarity: ref.rarity })
  }
  return (itemId) => refs.get(itemId) ?? { itemId, name: `Unknown item #${itemId}`, icon: null, rarity: null }
}
