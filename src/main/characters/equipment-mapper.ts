import { calculateGearAttributes, sumAttributes } from '@shared/character-attributes.ts'
import type { GearPieceAttributes } from '@shared/character-attributes.ts'
import type { EquipmentTab, EquippedItem } from '@shared/characters.ts'
import { toItemRef } from '@main/inventory/item-details-resolver.ts'
import type { Gw2Character, Gw2EquipmentItem, ItemAttributeDetails, ItemStatDefinition, NamedIcon } from '@main/gw2/gw2-schemas.ts'

/** Without the `builds` scope there are no tabs, so the plain equipment list stands in as one tab. */
const FALLBACK_TAB_NUMBER = 1
const FALLBACK_TAB_NAME = 'Equipped'

export interface RawEquipmentTab {
  tab: number
  name: string
  isActive: boolean
  equipment: Gw2EquipmentItem[]
}

export interface EquipmentLookups {
  items: ReadonlyMap<number, ItemAttributeDetails>
  skins: ReadonlyMap<number, NamedIcon>
  itemStats: ReadonlyMap<number, ItemStatDefinition>
}

export function rawEquipmentTabs(character: Readonly<Gw2Character>): RawEquipmentTab[] {
  if (character.equipment_tabs.length > 0) {
    // Gathering tools and similar slots belong to no template, so they only appear in the plain list.
    const untemplated = character.equipment.filter((piece) => piece.tabs.length === 0 && piece.slot !== undefined)
    return character.equipment_tabs.map((tab) => {
      const slots = new Set(tab.equipment.map((piece) => piece.slot))
      return {
        tab: tab.tab,
        name: tab.name,
        isActive: tab.is_active,
        equipment: [...tab.equipment, ...untemplated.filter((piece) => !slots.has(piece.slot))]
      }
    })
  }
  return [{ tab: FALLBACK_TAB_NUMBER, name: FALLBACK_TAB_NAME, isActive: true, equipment: character.equipment }]
}

export function equipmentIds(tabs: readonly RawEquipmentTab[]): { itemIds: number[]; skinIds: number[] } {
  const pieces = tabs.flatMap((tab) => tab.equipment)
  return {
    itemIds: [...new Set(pieces.flatMap((piece) => [piece.id, ...piece.upgrades, ...piece.infusions]))],
    skinIds: [...new Set(pieces.flatMap((piece) => (piece.skin === undefined ? [] : [piece.skin])))]
  }
}

/** Stat combination IDs: selected stats first, the item's fixed prefix otherwise. */
export function statIds(tabs: readonly RawEquipmentTab[], items: ReadonlyMap<number, ItemAttributeDetails>): number[] {
  const ids = tabs
    .flatMap((tab) => tab.equipment)
    .flatMap((piece) => {
      const id = piece.stats?.id ?? items.get(piece.id)?.details?.infix_upgrade?.id
      return id === undefined ? [] : [id]
    })
  return [...new Set(ids)]
}

function infixAttributes(details: Readonly<ItemAttributeDetails> | undefined): Partial<Record<string, number>> {
  return Object.fromEntries(
    (details?.details?.infix_upgrade?.attributes ?? []).map((entry) => [entry.attribute, entry.modifier])
  )
}

function pieceAttributes(piece: Readonly<Gw2EquipmentItem>, items: EquipmentLookups['items']): GearPieceAttributes {
  const item = items.get(piece.id)
  const own = piece.stats ? piece.stats.attributes : infixAttributes(item)
  const slotted = [...piece.upgrades, ...piece.infusions].map((id) => infixAttributes(items.get(id)))
  return { slot: piece.slot ?? '', attributes: sumAttributes(own, ...slotted), defense: item?.details?.defense ?? 0 }
}

function toEquippedItem(piece: Readonly<Gw2EquipmentItem>, lookups: Readonly<EquipmentLookups>): EquippedItem {
  const item = lookups.items.get(piece.id)
  const skin = piece.skin === undefined ? undefined : lookups.skins.get(piece.skin)
  const statId = piece.stats?.id ?? item?.details?.infix_upgrade?.id
  return {
    ...toItemRef(piece.id, item),
    slot: piece.slot ?? '',
    skin: skin ? { id: skin.id, name: skin.name, icon: skin.icon ?? null } : null,
    statsName: statId === undefined ? null : (lookups.itemStats.get(statId)?.name ?? null),
    upgrades: piece.upgrades.map((id) => toItemRef(id, lookups.items.get(id))),
    infusions: piece.infusions.map((id) => toItemRef(id, lookups.items.get(id)))
  }
}

export function toEquipmentTab(
  tab: Readonly<RawEquipmentTab>,
  profession: string,
  lookups: Readonly<EquipmentLookups>
): EquipmentTab {
  return {
    tab: tab.tab,
    name: tab.name,
    isActive: tab.isActive,
    items: tab.equipment.map((piece) => toEquippedItem(piece, lookups)),
    attributes: calculateGearAttributes(
      tab.equipment.map((piece) => pieceAttributes(piece, lookups.items)),
      profession
    )
  }
}
