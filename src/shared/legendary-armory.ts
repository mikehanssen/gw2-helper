import { normalizeSearchText } from '@shared/inventory.ts'

export type ArmoryCategoryId =
  | 'heavy-armor'
  | 'medium-armor'
  | 'light-armor'
  | 'weapons'
  | 'back'
  | 'trinkets'
  | 'runes'
  | 'sigils'
  | 'relics'
  | 'other'

export interface ArmoryItem {
  itemId: number
  name: string
  icon: string | null
  /** Copies unlocked in the armory; 0 when the account has none. */
  count: number
  /** Copies the armory can hold (e.g. 2 for rings, 1 for armor pieces). */
  maxCount: number
}

export interface ArmoryCategory {
  id: ArmoryCategoryId
  name: string
  items: ArmoryItem[]
}

export interface LegendaryArmory {
  fetchedAt: string
  categories: ArmoryCategory[]
}

export type ArmoryStatusFilter = 'all' | 'unlocked' | 'missing'

export interface ArmoryFilter {
  query: string
  status: ArmoryStatusFilter
}

export interface ArmoryTotals {
  /** Items with at least one copy unlocked. */
  unlockedItems: number
  /** Items unlocked up to their maximum count. */
  completeItems: number
  totalItems: number
}

function matchesStatus(item: Readonly<ArmoryItem>, status: ArmoryStatusFilter): boolean {
  if (status === 'unlocked') return item.count > 0
  if (status === 'missing') return item.count === 0
  return true
}

/** Keeps only matching items (every query word must appear in the name) and drops categories left empty. */
export function filterLegendaryArmory(
  categories: readonly ArmoryCategory[],
  filter: Readonly<ArmoryFilter>
): ArmoryCategory[] {
  const words = normalizeSearchText(filter.query).split(/\s+/).filter(Boolean)
  return categories
    .map((category) => ({
      ...category,
      items: category.items.filter((item) => {
        if (!matchesStatus(item, filter.status)) return false
        const name = normalizeSearchText(item.name)
        return words.every((word) => name.includes(word))
      })
    }))
    .filter((category) => category.items.length > 0)
}

export function armoryTotals(categories: readonly ArmoryCategory[]): ArmoryTotals {
  const items = categories.flatMap((category) => category.items)
  return {
    unlockedItems: items.filter((item) => item.count > 0).length,
    completeItems: items.filter((item) => item.count >= item.maxCount).length,
    totalItems: items.length
  }
}
