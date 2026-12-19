import { matchesQueryWords, toQueryWords } from '@shared/search-text.ts'
import { filterGroups, matchesUnlockStatus } from '@shared/collections.ts'
import type { UnlockStatusFilter } from '@shared/collections.ts'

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

export type ArmoryStatusFilter = UnlockStatusFilter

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

/** Keeps only matching items (every query word must appear in the name) and drops categories left empty. */
export function filterLegendaryArmory(
  categories: readonly ArmoryCategory[],
  filter: Readonly<ArmoryFilter>
): ArmoryCategory[] {
  const words = toQueryWords(filter.query)
  return filterGroups(categories, 'items', (item) => {
    if (!matchesUnlockStatus(item.count > 0, filter.status)) return false
    return matchesQueryWords(item.name, words)
  })
}

export function armoryTotals(categories: readonly ArmoryCategory[]): ArmoryTotals {
  const items = categories.flatMap((category) => category.items)
  return {
    unlockedItems: items.filter((item) => item.count > 0).length,
    completeItems: items.filter((item) => item.count >= item.maxCount).length,
    totalItems: items.length
  }
}
