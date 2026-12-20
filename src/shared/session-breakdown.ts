import { netItemDeltas, toDeltaMap } from '@shared/item-session.ts'
import { unitValue } from '@shared/loot-value.ts'
import type { ItemValues, ValuationMode } from '@shared/loot-value.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'
import { applyCrafts, tradeTotal, tradedUnits, tradesWithin, totalCoin } from '@shared/trading-post.ts'
import type { SessionCraft, TradingPostTrade, TradingPostTrades } from '@shared/trading-post.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import { changeDelta } from '@shared/wallet-session.ts'
import type { SessionDetails } from '@shared/wallet-session.ts'

/** Where a session's value came from and went, in copper. */
export interface SessionBreakdown {
  /** Coin income plus looted items: what the session made, whatever it was spent on afterwards. */
  earned: number
  coinIncome: number
  /** Items gained other than by buying or crafting. */
  loot: number
  /** Coin that left outside Trading Post purchases: vendors, waypoints, repairs, listing fees, gem exchange. */
  spent: number
  /** Coin paid for Trading Post purchases; the items count at that price, so buying neither earns nor loses. */
  bought: number
  /** Value of items sold on the Trading Post that were owned before the session. */
  sold: number
  /** Value of items consumed, salvaged, deleted or crafted with a recipe the API doesn't list. */
  usedUp: number
  /** Crafts detected; a craft is valued at the cost of its ingredients, so it neither earns nor loses. */
  crafted: number
  /** Earned − spent − sold − used up. */
  net: number
  /** False when items weren't tracked or couldn't be priced; item figures are then 0. */
  hasItemValues: boolean
}

/** Cumulative figures at one snapshot, for the chart and the snapshot list. */
export interface TimelinePoint {
  at: string
  earned: number
  /** Coin spent plus items sold and used up. */
  outgoing: number
  net: number
}

interface ItemFlows {
  loot: number
  sold: number
  usedUp: number
  crafted: number
}

interface CoinFlows {
  income: number
  spent: number
  bought: number
}

const NO_TRADES: TradingPostTrades = { purchases: [], sales: [] }

function unitPrice(values: Readonly<ItemValues>, itemId: number, mode: ValuationMode): number {
  const input = values[String(itemId)]
  return input ? unitValue(input, mode).unitValue : 0
}

/** Bought units come out first (valued at the price paid), then crafts, then units sold; the rest is loot or used up. */
function classifyItems(
  deltas: ReadonlyMap<number, number>,
  trades: Readonly<TradingPostTrades>,
  crafts: readonly SessionCraft[],
  values: Readonly<ItemValues>,
  mode: ValuationMode
): ItemFlows {
  const afterPurchases = new Map(deltas)
  for (const [itemId, units] of tradedUnits(trades.purchases)) {
    afterPurchases.set(itemId, (afterPurchases.get(itemId) ?? 0) - units)
  }
  const { deltas: remaining, counts } = applyCrafts(afterPurchases, crafts)
  const soldUnits = tradedUnits(trades.sales)
  const flows: ItemFlows = { loot: 0, sold: 0, usedUp: 0, crafted: counts.reduce((sum, count) => sum + count, 0) }
  for (const [itemId, delta] of remaining) {
    const price = unitPrice(values, itemId, mode)
    const sold = Math.min(soldUnits.get(itemId) ?? 0, Math.max(-delta, 0))
    const rest = delta + sold
    flows.sold += sold * price
    if (rest > 0) flows.loot += rest * price
    else flows.usedUp += -rest * price
  }
  return flows
}

/**
 * Coin flow per interval between snapshots, with Trading Post purchases added back so buying doesn't hide what was
 * earned in the same interval. A purchase belongs to the interval its fill time falls in, or the last one.
 */
function coinFlowsOf(coinChanges: readonly number[], intervalEnds: readonly string[], purchases: readonly TradingPostTrade[]): CoinFlows {
  const flows: CoinFlows = { income: 0, spent: 0, bought: 0 }
  coinChanges.forEach((change, index) => {
    const from = index === 0 ? null : (intervalEnds[index - 1] ?? null)
    const to = index === coinChanges.length - 1 ? null : (intervalEnds[index] ?? null)
    const paid = tradesWithin(purchases, from, to).reduce((sum, trade) => sum + tradeTotal(trade), 0)
    const adjusted = change + paid
    flows.bought += paid
    if (adjusted > 0) flows.income += adjusted
    else flows.spent += -adjusted
  })
  return flows
}

function toBreakdown(coin: Readonly<CoinFlows>, items: Readonly<ItemFlows>, hasItemValues: boolean): SessionBreakdown {
  const earned = coin.income + items.loot
  return {
    earned,
    coinIncome: coin.income,
    loot: items.loot,
    spent: coin.spent,
    bought: coin.bought,
    sold: items.sold,
    usedUp: items.usedUp,
    crafted: items.crafted,
    net: earned - coin.spent - items.sold - items.usedUp,
    hasItemValues
  }
}

function coinChangesOf(checkpoints: readonly SessionCheckpoint[]): number[] {
  return checkpoints.slice(1).map((checkpoint, index) => {
    const previous = checkpoints[index]
    return previous ? totalCoin(checkpoint.coin) - totalCoin(previous.coin) : 0
  })
}

function hasValues(session: Readonly<SessionDetails>): boolean {
  return session.itemChanges !== null && session.itemValues !== undefined
}

/** Sessions stored before snapshots were taken: one interval from start to stop, wallet coin only. */
function legacyBreakdown(session: Readonly<SessionDetails>, mode: ValuationMode): SessionBreakdown {
  const coinChange = session.changes.find((change) => change.id === COIN_CURRENCY_ID)
  const trades = session.trades ?? NO_TRADES
  const coin = coinFlowsOf([coinChange ? changeDelta(coinChange) : 0], [], trades.purchases)
  const deltas = session.itemChanges ? netItemDeltas(session.itemChanges) : new Map<number, number>()
  const items = classifyItems(deltas, trades, session.crafts, session.itemValues ?? {}, mode)
  return toBreakdown(coin, items, hasValues(session))
}

/** Earned, spent and net at every snapshot; empty for sessions without snapshots. */
export function sessionTimeline(session: Readonly<SessionDetails>, mode: ValuationMode): TimelinePoint[] {
  const { checkpoints } = session
  const trades = session.trades ?? NO_TRADES
  const values = session.itemValues ?? {}
  const coinChanges = coinChangesOf(checkpoints)
  const ends = checkpoints.slice(1).map((checkpoint) => checkpoint.at)
  const deltas = new Map<number, number>()
  return checkpoints.map((checkpoint, index) => {
    for (const [itemId, delta] of toDeltaMap(index === 0 ? {} : (checkpoint.itemDeltas ?? {}))) {
      deltas.set(itemId, (deltas.get(itemId) ?? 0) + delta)
    }
    const isLast = index === checkpoints.length - 1
    // Trades filled after the last snapshot (the API lags) still belong to the session.
    const upTo = isLast ? null : checkpoint.at
    const tradesSoFar = {
      purchases: tradesWithin(trades.purchases, null, upTo),
      sales: tradesWithin(trades.sales, null, upTo)
    }
    const coin = coinFlowsOf(coinChanges.slice(0, index), ends.slice(0, index), tradesSoFar.purchases)
    const breakdown = toBreakdown(coin, classifyItems(deltas, tradesSoFar, session.crafts, values, mode), true)
    return {
      at: checkpoint.at,
      earned: breakdown.earned,
      outgoing: breakdown.spent + breakdown.sold + breakdown.usedUp,
      net: breakdown.net
    }
  })
}

/** Earned, spent, bought, sold and used up over the whole session, valued with `mode`. */
export function breakdownSession(session: Readonly<SessionDetails>, mode: ValuationMode): SessionBreakdown {
  if (session.checkpoints.length < 2) return legacyBreakdown(session, mode)
  const trades = session.trades ?? NO_TRADES
  const coin = coinFlowsOf(
    coinChangesOf(session.checkpoints),
    session.checkpoints.slice(1).map((checkpoint) => checkpoint.at),
    trades.purchases
  )
  const deltas = session.itemChanges ? netItemDeltas(session.itemChanges) : new Map<number, number>()
  const items = classifyItems(deltas, trades, session.crafts, session.itemValues ?? {}, mode)
  return toBreakdown(coin, items, hasValues(session))
}
