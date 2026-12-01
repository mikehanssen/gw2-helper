import { normalizeSearchText } from '@shared/inventory.ts'

/** Every bank tab holds this many slots; the API returns all tabs as one flat list. */
export const BANK_TAB_SIZE = 30

export interface BankItem {
  itemId: number
  name: string
  icon: string | null
  rarity: string | null
  count: number
}

export interface BankSlot {
  /** Position across the whole bank, so it stays unique and stable while filtering. */
  index: number
  /** `null` when the slot is empty. */
  item: BankItem | null
}

export interface BankTab {
  /** 1-based, as shown in game. */
  number: number
  slots: BankSlot[]
}

export interface BankContents {
  fetchedAt: string
  tabs: BankTab[]
}

/** One entry per distinct item, with its count summed over every tab. */
export interface BankItemSummary extends BankItem {
  /** 1-based tab numbers holding the item, ascending. */
  tabNumbers: number[]
}

export interface BankTotals {
  usedSlots: number
  totalSlots: number
  itemCount: number
  distinctItems: number
}

function matchesQuery(name: string, words: readonly string[]): boolean {
  const normalized = normalizeSearchText(name)
  return words.every((word) => normalized.includes(word))
}

function toQueryWords(query: string): string[] {
  return normalizeSearchText(query).split(/\s+/).filter(Boolean)
}

/** A blank query keeps every tab intact (empty slots included); otherwise only matching items remain. */
export function filterBankTabs(tabs: readonly BankTab[], query: string): BankTab[] {
  const words = toQueryWords(query)
  if (words.length === 0) return [...tabs]
  return tabs
    .map((tab) => ({ ...tab, slots: tab.slots.filter((slot) => slot.item !== null && matchesQuery(slot.item.name, words)) }))
    .filter((tab) => tab.slots.length > 0)
}

/** Merges stacks of the same item across all tabs, most plentiful first (ties by name). */
export function summarizeBankItems(tabs: readonly BankTab[], query = ''): BankItemSummary[] {
  const words = toQueryWords(query)
  const byItem = new Map<number, BankItemSummary>()
  for (const tab of tabs) {
    for (const { item } of tab.slots) {
      if (!item || !matchesQuery(item.name, words)) continue
      const existing = byItem.get(item.itemId)
      byItem.set(
        item.itemId,
        existing
          ? {
              ...existing,
              count: existing.count + item.count,
              tabNumbers: existing.tabNumbers.includes(tab.number)
                ? existing.tabNumbers
                : [...existing.tabNumbers, tab.number]
            }
          : { ...item, tabNumbers: [tab.number] }
      )
    }
  }
  return [...byItem.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function bankTotals(tabs: readonly BankTab[]): BankTotals {
  const items = tabs.flatMap((tab) => tab.slots).flatMap((slot) => (slot.item ? [slot.item] : []))
  return {
    usedSlots: items.length,
    totalSlots: tabs.reduce((sum, tab) => sum + tab.slots.length, 0),
    itemCount: items.reduce((sum, item) => sum + item.count, 0),
    distinctItems: new Set(items.map((item) => item.itemId)).size
  }
}
