import { describe, expect, it } from 'vitest'
import { filterCurrencies } from '@shared/wallet.ts'
import type { WalletCurrency } from '@shared/wallet.ts'

function currency(id: number, name: string, order: number, amount: number, description = ''): WalletCurrency {
  return { id, name, description, icon: '', order, amount }
}

const CURRENCIES = [
  currency(23, 'Spirit Shard', 103, 300, 'Used by Miyani'),
  currency(1, 'Coin', 101, 1_234_567),
  currency(70, 'Legendary Insight', 360, 0, 'Earned in raids'),
  currency(2, 'Karma', 102, 50_000)
]

const ALL = { query: '', isOwnedOnly: false, sort: 'game' } as const

describe('filterCurrencies', () => {
  it('test_filter_gameOrder_sortsByOrderField', () => {
    expect(filterCurrencies(CURRENCIES, ALL).map((entry) => entry.id)).toEqual([1, 2, 23, 70])
  })

  it('test_filter_ownedOnly_hidesZeroAmounts', () => {
    expect(filterCurrencies(CURRENCIES, { ...ALL, isOwnedOnly: true }).map((entry) => entry.id)).toEqual([1, 2, 23])
  })

  it('test_filter_query_matchesNameOrDescription', () => {
    expect(filterCurrencies(CURRENCIES, { ...ALL, query: 'SHARD' }).map((entry) => entry.id)).toEqual([23])
    expect(filterCurrencies(CURRENCIES, { ...ALL, query: 'raids' }).map((entry) => entry.id)).toEqual([70])
  })

  it('test_filter_sortByAmountAndName', () => {
    expect(filterCurrencies(CURRENCIES, { ...ALL, sort: 'amount' }).map((entry) => entry.id)).toEqual([1, 2, 23, 70])
    expect(filterCurrencies(CURRENCIES, { ...ALL, sort: 'name' }).map((entry) => entry.name)).toEqual([
      'Coin',
      'Karma',
      'Legendary Insight',
      'Spirit Shard'
    ])
  })

  it('test_filter_doesNotMutateInput', () => {
    const copy = [...CURRENCIES]
    filterCurrencies(CURRENCIES, { ...ALL, sort: 'name' })
    expect(CURRENCIES).toEqual(copy)
  })
})
