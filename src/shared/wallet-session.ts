import { z } from 'zod'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import type { WalletCurrency } from '@shared/wallet.ts'

/** Older sessions are dropped once this many are stored per account. */
export const MAX_WALLET_SESSIONS = 50

export const walletSessionIdSchema = z.string().min(1).max(100)

/** Balance per currency ID (object keys are strings in JSON). */
export const walletBalancesSchema = z.record(z.string(), z.number().int().nonnegative())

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
  startBalances: walletBalancesSchema
})

export const walletSessionSchema = z.object({
  id: walletSessionIdSchema,
  startedAt: z.string(),
  endedAt: z.string(),
  /** Only currencies whose balance changed, in wallet order with coin first. */
  changes: z.array(walletChangeSchema)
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
  endedAt: string
): WalletSessionState {
  if (!state.active) return state
  const session: WalletSession = {
    id: state.active.id,
    startedAt: state.active.startedAt,
    endedAt,
    changes: diffWallet(state.active.startBalances, currencies)
  }
  return { active: null, history: [session, ...state.history].slice(0, MAX_WALLET_SESSIONS) }
}
