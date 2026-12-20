import type { ItemChange, ItemChanges, ItemSnapshot } from '@shared/item-session.ts'
import type { ActiveWalletSession, WalletSession } from '@shared/wallet-session.ts'

export const SESSION_START = '2026-12-18T10:00:00.000Z'
export const SESSION_END = '2026-12-18T12:00:00.000Z'

export function buildItemSnapshot(parts: Partial<ItemSnapshot> = {}): ItemSnapshot {
  return { inventory: {}, materials: {}, delivery: {}, listings: {}, ...parts }
}

export function buildItemChanges(parts: Partial<ItemChanges> = {}): ItemChanges {
  return { inventory: [], materials: [], delivery: [], listings: [], ...parts }
}

export function buildItemChange(itemId: number, before: number, after: number): ItemChange {
  return { itemId, name: `Item ${itemId}`, icon: null, rarity: null, before, after }
}

export function buildActiveSession(overrides: Partial<ActiveWalletSession> = {}): ActiveWalletSession {
  return {
    id: 'active',
    startedAt: SESSION_START,
    startBalances: {},
    startItems: null,
    tracksTradingPost: false,
    checkpoints: [],
    latest: null,
    ...overrides
  }
}

export function buildWalletSession(overrides: Partial<WalletSession> = {}): WalletSession {
  return {
    id: 'session',
    startedAt: SESSION_START,
    endedAt: SESSION_END,
    changes: [],
    itemChanges: null,
    checkpoints: [],
    trades: null,
    crafts: [],
    itemRefs: [],
    ...overrides
  }
}
