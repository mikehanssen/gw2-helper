import { z } from 'zod'
import { idCountsSchema, itemRefSchema } from '@shared/schemas.ts'
import { allItemChanges, itemChangesSchema, itemSnapshotSchema } from '@shared/item-session.ts'
import { itemValuesSchema } from '@shared/loot-value.ts'
import { sessionCheckpointSchema } from '@shared/session-timeline.ts'
import { coinHoldingsSchema, sessionCraftSchema, tradingPostTradesSchema } from '@shared/trading-post.ts'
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

/** Everything read at the newest snapshot, so the next one can be stored as a difference. */
export const sessionStateSnapshotSchema = z.object({
  at: z.string(),
  balances: walletBalancesSchema,
  coin: coinHoldingsSchema,
  items: itemSnapshotSchema.nullable()
})

export const activeWalletSessionSchema = z.object({
  id: walletSessionIdSchema,
  startedAt: z.string(),
  startBalances: walletBalancesSchema,
  /** Null when items couldn't be read at the start (e.g. the key lacks inventory access) or for older sessions. */
  startItems: itemSnapshotSchema.nullable().default(null),
  /** False when the Trading Post couldn't be read at the start; it is then left out for the whole session. */
  tracksTradingPost: z.boolean().default(false),
  /** Oldest first; the first is the start. Empty for sessions started before snapshots were taken. */
  checkpoints: z.array(sessionCheckpointSchema).default([]),
  latest: sessionStateSnapshotSchema.nullable().default(null)
})

/** Session data beyond the wallet changes; every field defaults for sessions stored before it existed. */
const sessionDetailFields = {
  /** Null when items weren't tracked for this session. */
  itemChanges: itemChangesSchema.nullable().default(null),
  /** Prices of the items involved; absent for older sessions or when prices failed. */
  itemValues: itemValuesSchema.optional(),
  /** Snapshots taken while the session ran, oldest first, ending with the stop. */
  checkpoints: z.array(sessionCheckpointSchema).default([]),
  /** Trading Post buys and sales filled during the session; null when the Trading Post wasn't tracked. */
  trades: tradingPostTradesSchema.nullable().default(null),
  crafts: z.array(sessionCraftSchema).default([]),
  /** Names and icons for items in snapshots, trades and crafts that aren't in `itemChanges`. */
  itemRefs: z.array(itemRefSchema).default([])
}

export const walletSessionSchema = z.object({
  id: walletSessionIdSchema,
  startedAt: z.string(),
  endedAt: z.string(),
  /** Only currencies whose balance changed, in wallet order with coin first. */
  changes: z.array(walletChangeSchema),
  ...sessionDetailFields
})

/** What changed so far in the running session. */
export const walletSessionPreviewSchema = z.object({
  fetchedAt: z.string(),
  changes: z.array(walletChangeSchema),
  ...sessionDetailFields
})

export const walletSessionStateSchema = z.object({
  active: activeWalletSessionSchema.nullable(),
  /** Newest first. */
  history: z.array(walletSessionSchema)
})

export type WalletBalances = z.infer<typeof walletBalancesSchema>
export type WalletChange = z.infer<typeof walletChangeSchema>
export type SessionStateSnapshot = z.infer<typeof sessionStateSnapshotSchema>
export type ActiveWalletSession = z.infer<typeof activeWalletSessionSchema>
export type WalletSession = z.infer<typeof walletSessionSchema>
export type WalletSessionState = z.infer<typeof walletSessionStateSchema>
export type WalletSessionPreview = z.infer<typeof walletSessionPreviewSchema>
/** What a stopped session stores besides its ID and times. */
export type SessionResult = Omit<WalletSession, 'id' | 'startedAt' | 'endedAt'>
/** A stored session or the running one's preview, with `endedAt` as "now" while it runs. */
export type SessionDetails = SessionResult & Pick<WalletSession, 'startedAt' | 'endedAt'>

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

/** Ends the active session with `result`, keeping at most `MAX_WALLET_SESSIONS`. */
export function completeSession(
  state: Readonly<WalletSessionState>,
  result: Readonly<SessionResult>,
  endedAt: string
): WalletSessionState {
  if (!state.active) return state
  const session: WalletSession = { id: state.active.id, startedAt: state.active.startedAt, endedAt, ...result }
  return { active: null, history: [session, ...state.history].slice(0, MAX_WALLET_SESSIONS) }
}

/** Wallet plus item changes, e.g. for a session's summary line. */
export function countSessionChanges(session: Readonly<Pick<WalletSession, 'changes' | 'itemChanges'>>): number {
  const { changes, itemChanges } = session
  return changes.length + (itemChanges ? allItemChanges(itemChanges).length : 0)
}
