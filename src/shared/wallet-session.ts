import { z } from 'zod'
import { idCountsSchema } from '@shared/schemas.ts'
import { itemChangesSchema, itemSnapshotSchema } from '@shared/item-session.ts'
import type { ItemChanges } from '@shared/item-session.ts'
import { itemValuesSchema, valueItemChanges } from '@shared/loot-value.ts'
import type { ItemValues, ValuationMode } from '@shared/loot-value.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import type { WalletCurrency } from '@shared/wallet.ts'

/** Older sessions are dropped once this many are stored per account. */
export const MAX_WALLET_SESSIONS = 50

export const walletSessionIdSchema = z.string().min(1).max(100)

/** Balance per currency ID (object keys are strings in JSON). */
export const walletBalancesSchema = idCountsSchema

export const walletChangeSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  icon: z.string(),
  before: z.number().int().nonnegative(),
  after: z.number().int().nonnegative()
})

export const activeWalletSessionSchema = z.object({
  id: walletSessionIdSchema,
  startedAt: z.string(),
  startBalances: walletBalancesSchema,
  /** Null when items couldn't be read at the start (e.g. the key lacks inventory access) or for older sessions. */
  startItems: itemSnapshotSchema.nullable().default(null)
})

export const walletSessionSchema = z.object({
  id: walletSessionIdSchema,
  startedAt: z.string(),
  endedAt: z.string(),
  /** Only currencies whose balance changed, in wallet order with coin first. */
  changes: z.array(walletChangeSchema),
  /** Null when items weren't tracked for this session. */
  itemChanges: itemChangesSchema.nullable().default(null),
  /** Prices of the changed items when the session stopped; absent for older sessions or when prices failed. */
  itemValues: itemValuesSchema.optional()
})

/** What changed so far in the running session. */
export const walletSessionPreviewSchema = z.object({
  fetchedAt: z.string(),
  changes: z.array(walletChangeSchema),
  itemChanges: itemChangesSchema.nullable(),
  /** Current prices of the changed items; absent when they could not be fetched. */
  itemValues: itemValuesSchema.optional()
})

export const walletSessionStateSchema = z.object({
  active: activeWalletSessionSchema.nullable(),
  /** Newest first. */
  history: z.array(walletSessionSchema)
})

export type WalletBalances = z.infer<typeof walletBalancesSchema>
export type WalletChange = z.infer<typeof walletChangeSchema>
export type ActiveWalletSession = z.infer<typeof activeWalletSessionSchema>
export type WalletSession = z.infer<typeof walletSessionSchema>
export type WalletSessionState = z.infer<typeof walletSessionStateSchema>
export type WalletSessionPreview = z.infer<typeof walletSessionPreviewSchema>

export const EMPTY_WALLET_SESSION_STATE: WalletSessionState = { active: null, history: [] }

export function toBalances(currencies: readonly WalletCurrency[]): WalletBalances {
  return Object.fromEntries(currencies.map((currency) => [String(currency.id), currency.amount]))
}

/** Currencies whose balance differs from `start`; ones missing from `start` count as starting at 0. */
export function diffWallet(start: Readonly<WalletBalances>, currencies: readonly WalletCurrency[]): WalletChange[] {
  return currencies
    .map((currency) => ({ currency, before: start[String(currency.id)] ?? 0 }))
    .filter(({ currency, before }) => currency.amount !== before)
    .sort(
      (a, b) =>
        Number(b.currency.id === COIN_CURRENCY_ID) - Number(a.currency.id === COIN_CURRENCY_ID) ||
        a.currency.order - b.currency.order
    )
    .map(({ currency, before }) => ({
      id: currency.id,
      name: currency.name,
      icon: currency.icon,
      before,
      after: currency.amount
    }))
}

export function changeDelta(change: Readonly<WalletChange>): number {
  return change.after - change.before
}

/** Ends the active session with the balances in `currencies`, keeping at most `MAX_WALLET_SESSIONS`. */
export function completeSession(
  state: Readonly<WalletSessionState>,
  currencies: readonly WalletCurrency[],
  itemChanges: ItemChanges | null,
  endedAt: string,
  itemValues?: ItemValues
): WalletSessionState {
  if (!state.active) return state
  const session: WalletSession = {
    id: state.active.id,
    startedAt: state.active.startedAt,
    endedAt,
    changes: diffWallet(state.active.startBalances, currencies),
    itemChanges,
    ...(itemValues ? { itemValues } : {})
  }
  return { active: null, history: [session, ...state.history].slice(0, MAX_WALLET_SESSIONS) }
}

/** Wallet plus item changes, e.g. for a session's summary line. */
export function countSessionChanges(session: Readonly<Pick<WalletSession, 'changes' | 'itemChanges'>>): number {
  const { changes, itemChanges } = session
  return changes.length + (itemChanges ? itemChanges.inventory.length + itemChanges.materials.length : 0)
}

export interface SessionValue {
  /** Change in coin, in copper. */
  coin: number
  /** Net value of the item changes; null when items weren't tracked or couldn't be priced. */
  items: number | null
  total: number
}

/** Coin plus the value of looted (and used-up) items, priced with `mode`. */
export function summarizeSessionValue(
  session: Readonly<Pick<WalletSession, 'changes' | 'itemChanges' | 'itemValues'>>,
  mode: ValuationMode
): SessionValue {
  const coinChange = session.changes.find((change) => change.id === COIN_CURRENCY_ID)
  const coin = coinChange ? changeDelta(coinChange) : 0
  const items =
    session.itemChanges && session.itemValues ? valueItemChanges(session.itemChanges, session.itemValues, mode).itemTotal : null
  return { coin, items, total: coin + (items ?? 0) }
}
