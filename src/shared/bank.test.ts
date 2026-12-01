import { describe, expect, it } from 'vitest'
import { bankTotals, filterBankTabs, summarizeBankItems } from '@shared/bank.ts'
import type { BankItem, BankSlot, BankTab } from '@shared/bank.ts'

function item(itemId: number, name: string, count: number): BankItem {
  return { itemId, name, icon: null, rarity: null, count }
}

function slot(index: number, content: BankItem | null): BankSlot {
  return { index, item: content }
}

const TABS: BankTab[] = [
  { number: 1, slots: [slot(0, item(1, 'Glob of Ectoplasm', 250)), slot(1, null), slot(2, item(2, 'Mystic Clover', 3))] },
  { number: 2, slots: [slot(3, item(1, 'Glob of Ectoplasm', 50)), slot(4, item(3, 'Éclair Tonic', 3)), slot(5, null)] },
  { number: 3, slots: [slot(6, null), slot(7, null), slot(8, null)] }
]

describe('filterBankTabs', () => {
  it('test_filter_blankQuery_keepsTabsAndEmptySlots', () => {
    expect(filterBankTabs(TABS, '  ')).toEqual(TABS)
  })

  it('test_filter_query_keepsMatchingItemsAccentInsensitive', () => {
    expect(filterBankTabs(TABS, 'ECLAIR')).toEqual([{ number: 2, slots: [slot(4, item(3, 'Éclair Tonic', 3))] }])
  })

  it('test_filter_queryWithoutMatches_returnsNoTabs', () => {
    expect(filterBankTabs(TABS, 'legendary')).toEqual([])
  })
})

describe('summarizeBankItems', () => {
  it('test_summarize_mergesStacksAcrossTabs_sortedByCountThenName', () => {
    expect(summarizeBankItems(TABS)).toEqual([
      { ...item(1, 'Glob of Ectoplasm', 300), tabNumbers: [1, 2] },
      { ...item(3, 'Éclair Tonic', 3), tabNumbers: [2] },
      { ...item(2, 'Mystic Clover', 3), tabNumbers: [1] }
    ])
  })

  it('test_summarize_sameItemTwiceInOneTab_listsTabOnce', () => {
    const tabs: BankTab[] = [{ number: 1, slots: [slot(0, item(1, 'Ecto', 1)), slot(1, item(1, 'Ecto', 2))] }]

    expect(summarizeBankItems(tabs)).toEqual([{ ...item(1, 'Ecto', 3), tabNumbers: [1] }])
  })

  it('test_summarize_query_filtersItems', () => {
    expect(summarizeBankItems(TABS, 'clover').map((summary) => summary.itemId)).toEqual([2])
  })
})

describe('bankTotals', () => {
  it('test_totals_countsSlotsItemsAndDistinctItems', () => {
    expect(bankTotals(TABS)).toEqual({ usedSlots: 4, totalSlots: 9, itemCount: 306, distinctItems: 3 })
  })
})
