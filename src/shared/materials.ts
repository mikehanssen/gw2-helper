import { normalizeSearchText } from '@shared/inventory.ts'

export interface MaterialSlot {
  itemId: number
  name: string
  icon: string | null
  rarity: string | null
  /** 0 when the slot exists in storage but holds nothing. */
  count: number
}

export interface MaterialStorageCategory {
  id: number
  name: string
  /** In the same order as the in-game material storage tab. */
  slots: MaterialSlot[]
}

export interface MaterialStorage {
  fetchedAt: string
  categories: MaterialStorageCategory[]
}

export interface MaterialFilter {
  query: string
  isInStockOnly: boolean
}

export interface MaterialTotals {
  /** Slots holding at least one item. */
  filledSlots: number
  totalSlots: number
  itemCount: number
}

/** Keeps only matching slots (every query word must appear in the name) and drops categories left empty. */
export function filterMaterialStorage(
  categories: readonly MaterialStorageCategory[],
  filter: Readonly<MaterialFilter>
): MaterialStorageCategory[] {
  const words = normalizeSearchText(filter.query).split(/\s+/).filter(Boolean)
  return categories
    .map((category) => ({
      ...category,
      slots: category.slots.filter((slot) => {
        if (filter.isInStockOnly && slot.count === 0) return false
        const name = normalizeSearchText(slot.name)
        return words.every((word) => name.includes(word))
      })
    }))
    .filter((category) => category.slots.length > 0)
}

export function materialTotals(categories: readonly MaterialStorageCategory[]): MaterialTotals {
  const slots = categories.flatMap((category) => category.slots)
  return {
    filledSlots: slots.filter((slot) => slot.count > 0).length,
    totalSlots: slots.length,
    itemCount: slots.reduce((sum, slot) => sum + slot.count, 0)
  }
}
