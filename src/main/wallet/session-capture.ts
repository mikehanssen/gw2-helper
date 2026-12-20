import type { InventoryIndex } from '@shared/inventory.ts'
import { diffItemTotals, NO_TRADING_POST_ITEMS, toItemSnapshot } from '@shared/item-session.ts'
import type { SignedCounts, TradingPostItems } from '@shared/item-session.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'
import type { CoinHoldings } from '@shared/trading-post.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import type { WalletCurrency } from '@shared/wallet.ts'
import { toBalances } from '@shared/wallet-session.ts'
import type { ActiveWalletSession, SessionStateSnapshot, WalletBalances } from '@shared/wallet-session.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'
import { logger } from '@main/logger.ts'
import type { TradingPostService } from '@main/trading-post/trading-post-service.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'

export interface SessionCaptureDeps {
  walletService: Pick<WalletService, 'getOverview'>
  inventoryService: Pick<InventoryService, 'getIndex'>
  /** Optional: without it (or without the `tradingpost` scope) sessions track the wallet and items only. */
  tradingPostService?: Pick<TradingPostService, 'getHoldings'>
}

export interface CaptureOptions {
  at: string
  /** Bypass the wallet and inventory caches. */
  force: boolean
  /** `if-available` starts without items when they can't be read (e.g. the key lacks inventory access). */
  isTrackingItems: boolean | 'if-available'
  isTrackingTradingPost: boolean
  /** The previous state, whose Trading Post figures stand in when the Trading Post can't be read this time. */
  previous: SessionStateSnapshot | null
}

export interface CapturedState {
  snapshot: SessionStateSnapshot
  currencies: WalletCurrency[]
  /** The inventory index read, for naming items; null when items aren't tracked. */
  index: InventoryIndex | null
  /** False when the Trading Post was not read, either by choice or because it failed. */
  hasTradingPost: boolean
}

interface TradingPostRead {
  coins: Pick<CoinHoldings, 'delivery' | 'buyOrders'>
  items: TradingPostItems
}

const NO_TRADING_POST: TradingPostRead = { coins: { delivery: 0, buyOrders: 0 }, items: NO_TRADING_POST_ITEMS }

function previousTradingPost(previous: SessionStateSnapshot | null): TradingPostRead {
  if (!previous) return NO_TRADING_POST
  return {
    coins: { delivery: previous.coin.delivery, buyOrders: previous.coin.buyOrders },
    items: previous.items ? { delivery: previous.items.delivery, listings: previous.items.listings } : NO_TRADING_POST_ITEMS
  }
}

/** Reads the wallet, items and Trading Post at one moment; only the wallet is required. */
export async function captureSessionState(
  { walletService, inventoryService, tradingPostService }: Readonly<SessionCaptureDeps>,
  accountId: string,
  options: Readonly<CaptureOptions>
): Promise<CapturedState> {
  async function readTradingPost(): Promise<TradingPostRead | null> {
    if (!options.isTrackingTradingPost || !tradingPostService) return null
    try {
      const holdings = await tradingPostService.getHoldings(accountId)
      return {
        coins: { delivery: holdings.deliveryCoins, buyOrders: holdings.buyOrderCoins },
        items: { delivery: holdings.delivery, listings: holdings.listings }
      }
    } catch (error) {
      logger.warn('Could not read the Trading Post for the play session', error)
      return null
    }
  }

  async function readItems(): Promise<InventoryIndex | null> {
    if (options.isTrackingItems === false) return null
    try {
      return await inventoryService.getIndex(accountId, { force: options.force })
    } catch (error) {
      if (options.isTrackingItems === true) throw error
      logger.warn('Starting session without item tracking', error)
      return null
    }
  }

  const [overview, index, tradingPost] = await Promise.all([
    walletService.getOverview(accountId, { force: options.force }),
    readItems(),
    readTradingPost()
  ])
  const { coins, items } = tradingPost ?? previousTradingPost(options.previous)
  const balances = toBalances(overview.currencies)
  return {
    snapshot: {
      at: options.at,
      balances,
      coin: { wallet: balances[String(COIN_CURRENCY_ID)] ?? 0, ...coins },
      items: index ? toItemSnapshot(index, items) : null
    },
    currencies: overview.currencies,
    index,
    hasTradingPost: tradingPost !== null
  }
}

/** Balance changes from `before` to `after`, with only the non-zero entries. */
function diffBalances(before: Readonly<WalletBalances>, after: Readonly<WalletBalances>): SignedCounts {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)])
  const deltas: SignedCounts = {}
  for (const key of keys) {
    const delta = (after[key] ?? 0) - (before[key] ?? 0)
    if (delta !== 0) deltas[key] = delta
  }
  return deltas
}

export function toCheckpoint(
  previous: Readonly<SessionStateSnapshot>,
  next: Readonly<SessionStateSnapshot>
): SessionCheckpoint {
  return {
    at: next.at,
    coin: next.coin,
    currencyDeltas: diffBalances(previous.balances, next.balances),
    itemDeltas: previous.items && next.items ? diffItemTotals(previous.items, next.items) : null
  }
}

export function startCheckpoint(snapshot: Readonly<SessionStateSnapshot>): SessionCheckpoint {
  return { at: snapshot.at, coin: snapshot.coin, currencyDeltas: {}, itemDeltas: snapshot.items ? {} : null }
}

/** Sessions started before snapshots existed: their start becomes the first snapshot, without the Trading Post. */
export function latestState(active: Readonly<ActiveWalletSession>): SessionStateSnapshot {
  return (
    active.latest ?? {
      at: active.startedAt,
      balances: active.startBalances,
      coin: { wallet: active.startBalances[String(COIN_CURRENCY_ID)] ?? 0, delivery: 0, buyOrders: 0 },
      items: active.startItems
    }
  )
}

export function checkpointsSoFar(active: Readonly<ActiveWalletSession>): SessionCheckpoint[] {
  return active.checkpoints.length > 0 ? active.checkpoints : [startCheckpoint(latestState(active))]
}
