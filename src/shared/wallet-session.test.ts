import { describe, expect, it } from 'vitest'
import type { WalletCurrency } from '@shared/wallet.ts'
import {
  MAX_WALLET_SESSIONS,
  completeSession,
  countSessionChanges,
  diffWallet,
  toBalances
} from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import {
  buildActiveSession,
  buildItemChanges,
  buildWalletSession,
  SESSION_END,
  SESSION_START
} from '@shared/session-test-fixtures.ts'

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
  const result = { changes: [], itemChanges: null, checkpoints: [], trades: null, crafts: [], itemRefs: [] }

  it('test_completeSession_noActiveSession_returnsStateUnchanged', () => {
    const state: WalletSessionState = { active: null, history: [] }

    expect(completeSession(state, result, SESSION_END)).toBe(state)
  })

  it('test_completeSession_activeSession_storesResultNewestFirst', () => {
    const state: WalletSessionState = {
      active: buildActiveSession({ id: 'new' }),
      history: [buildWalletSession({ id: 'old' })]
    }
    const changes = diffWallet({ '1': 100 }, [currency(1, 150)])

    const next = completeSession(state, { ...result, changes, itemChanges: buildItemChanges() }, SESSION_END)

    expect(next.active).toBeNull()
    expect(next.history.map((session) => session.id)).toEqual(['new', 'old'])
    expect(next.history[0]).toMatchObject({
      startedAt: SESSION_START,
      endedAt: SESSION_END,
      changes: [{ id: 1, before: 100, after: 150 }],
      itemChanges: buildItemChanges()
    })
  })

  it('test_completeSession_fullHistory_dropsOldest', () => {
    const history = Array.from({ length: MAX_WALLET_SESSIONS }, (_, index) => buildWalletSession({ id: `s${index}` }))
    const state: WalletSessionState = { active: buildActiveSession({ id: 'new' }), history }

    const next = completeSession(state, result, SESSION_END)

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

  it('test_countSessionChanges_trackedItems_addsEveryItemPart', () => {
    expect(countSessionChanges({ changes: [], itemChanges: buildItemChanges({ inventory: [item, item], materials: [item], delivery: [item] }) })).toBe(4)
  })
})
