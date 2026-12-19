import { describe, expect, it } from 'vitest'
import type { WalletCurrency } from '@shared/wallet.ts'
import {
  MAX_WALLET_SESSIONS,
  completeSession,
  countSessionChanges,
  diffWallet,
  summarizeSessionValue,
  toBalances
} from '@shared/wallet-session.ts'
import type { WalletSession, WalletSessionState } from '@shared/wallet-session.ts'

function currency(id: number, amount: number, order = id): WalletCurrency {
  return { id, name: `Currency ${id}`, description: '', icon: `icon-${id}`, order, amount }
}

describe('diffWallet', () => {
  it('test_diffWallet_unchangedBalances_returnsNothing', () => {
    const currencies = [currency(1, 100), currency(2, 5)]

    expect(diffWallet(toBalances(currencies), currencies)).toEqual([])
  })

  it('test_diffWallet_gainsAndLosses_returnsCoinFirstThenWalletOrder', () => {
    const start = toBalances([currency(1, 100), currency(2, 50), currency(3, 10)])

    const changes = diffWallet(start, [currency(3, 4, 0), currency(2, 80, 5), currency(1, 250, 9)])

    expect(changes.map((change) => [change.id, change.before, change.after])).toEqual([
      [1, 100, 250],
      [3, 10, 4],
      [2, 50, 80]
    ])
  })

  it('test_diffWallet_currencyMissingFromStart_countsFromZero', () => {
    expect(diffWallet({}, [currency(7, 3)])).toEqual([{ id: 7, name: 'Currency 7', icon: 'icon-7', before: 0, after: 3 }])
  })
})

describe('completeSession', () => {
  const ended = '2026-12-18T12:00:00.000Z'

  it('test_completeSession_noActiveSession_returnsStateUnchanged', () => {
    const state: WalletSessionState = { active: null, history: [] }

    expect(completeSession(state, [currency(1, 5)], null, ended)).toBe(state)
  })

  it('test_completeSession_activeSession_storesChangesNewestFirst', () => {
    const previous: WalletSession = { id: 'old', startedAt: ended, endedAt: ended, changes: [], itemChanges: null }
    const state: WalletSessionState = {
      active: { id: 'new', startedAt: '2026-12-18T10:00:00.000Z', startBalances: { '1': 100 }, startItems: null },
      history: [previous]
    }

    const itemChanges = { inventory: [], materials: [] }

    const next = completeSession(state, [currency(1, 150)], itemChanges, ended)

    expect(next.active).toBeNull()
    expect(next.history.map((session) => session.id)).toEqual(['new', 'old'])
    expect(next.history[0]).toMatchObject({ endedAt: ended, changes: [{ id: 1, before: 100, after: 150 }], itemChanges })
  })

  it('test_completeSession_fullHistory_dropsOldest', () => {
    const history = Array.from({ length: MAX_WALLET_SESSIONS }, (_, index) => ({
      id: `s${index}`,
      startedAt: ended,
      endedAt: ended,
      changes: [],
      itemChanges: null
    }))
    const state: WalletSessionState = { active: { id: 'new', startedAt: ended, startBalances: {}, startItems: null }, history }

    const next = completeSession(state, [], null, ended)

    expect(next.history).toHaveLength(MAX_WALLET_SESSIONS)
    expect(next.history[0]?.id).toBe('new')
    expect(next.history.at(-1)?.id).toBe(`s${MAX_WALLET_SESSIONS - 2}`)
  })
})

describe('countSessionChanges', () => {
  const item = { itemId: 1, name: 'Item', icon: null, rarity: null, before: 0, after: 1 }

  it('test_countSessionChanges_untrackedItems_countsWalletOnly', () => {
    expect(countSessionChanges({ changes: diffWallet({}, [currency(1, 5)]), itemChanges: null })).toBe(1)
  })

  it('test_countSessionChanges_trackedItems_addsInventoryAndMaterials', () => {
    expect(countSessionChanges({ changes: [], itemChanges: { inventory: [item, item], materials: [item] } })).toBe(3)
  })
})

describe('summarizeSessionValue', () => {
  const coinChange = { id: 1, name: 'Coin', icon: 'coin.png', before: 1_000, after: 1_500 }
  const itemChanges = {
    inventory: [{ itemId: 7, name: 'Ectoplasm', icon: null, rarity: 'Exotic', before: 0, after: 2 }],
    materials: []
  }

  it('test_summarizeSessionValue_pricedItems_addsItemValueToCoin', () => {
    const value = summarizeSessionValue(
      { changes: [coinChange], itemChanges, itemValues: { '7': { buy: 100, sell: 200, vendorValue: 1, flags: [] } } },
      'instant-sell'
    )

    expect(value).toEqual({ coin: 500, items: 170, total: 670 })
  })

  it('test_summarizeSessionValue_noValues_reportsItemsUnavailable', () => {
    expect(summarizeSessionValue({ changes: [coinChange], itemChanges }, 'listing')).toEqual({
      coin: 500,
      items: null,
      total: 500
    })
  })
})
