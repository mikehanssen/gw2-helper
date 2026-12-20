import { randomUUID } from 'node:crypto'
import type { ItemRef } from '@shared/characters.ts'
import type { InventoryIndex } from '@shared/inventory.ts'
import { changedItemIds, diffItemSnapshots, diffItemTotals, toDeltaMap } from '@shared/item-session.ts'
import type { ItemValues } from '@shared/loot-value.ts'
import { appendCheckpoint } from '@shared/session-timeline.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'
import { tradedUnits } from '@shared/trading-post.ts'
import type { SessionCraft, TradingPostTrades } from '@shared/trading-post.ts'
import { completeSession, diffWallet } from '@shared/wallet-session.ts'
import type { ActiveWalletSession, SessionResult, WalletSessionPreview, WalletSessionState } from '@shared/wallet-session.ts'
import { toItemRef } from '@main/inventory/item-details-resolver.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import { logger } from '@main/logger.ts'
import type { ItemValueLoader } from '@main/prices/item-value-loader.ts'
import type { CraftDetector } from '@main/recipes/craft-detector.ts'
import type { TradingPostService } from '@main/trading-post/trading-post-service.ts'
import {
  captureSessionState,
  checkpointsSoFar,
  latestState,
  startCheckpoint,
  toCheckpoint
} from '@main/wallet/session-capture.ts'
import type { CapturedState, SessionCaptureDeps } from '@main/wallet/session-capture.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'

export interface WalletSessionService {
  get: (accountId: string) => Promise<WalletSessionState>
  /** Snapshots the wallet, items and Trading Post; does nothing when a session is already running. */
  start: (accountId: string) => Promise<WalletSessionState>
  /** Adds a snapshot to the running session, so coin earned and spent between snapshots both count. */
  checkpoint: (accountId: string) => Promise<WalletSessionState>
  /** Changes since the running session started; `force` bypasses the wallet and inventory caches. */
  preview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<WalletSessionPreview>
  /** Snapshots everything again and stores the difference as a completed session. */
  stop: (accountId: string) => Promise<WalletSessionState>
  /** Ends the running session without storing it. */
  discard: (accountId: string) => Promise<WalletSessionState>
  remove: (accountId: string, sessionId: string) => Promise<WalletSessionState>
}

interface WalletSessionServiceDeps extends SessionCaptureDeps {
  tradingPostService?: Pick<TradingPostService, 'getHoldings' | 'getTrades'>
  /** Names items that left the account entirely, since the end snapshot no longer lists them. */
  resolveItemDetails: ItemDetailsResolver
  repository: WalletSessionRepository
  /** Prices for valuing loot; a session without values is still stored if this fails. */
  loadItemValues?: ItemValueLoader
  /** Finds crafts among the item changes; without it crafting counts as items used up and gained. */
  detectCrafts?: CraftDetector
  now?: () => Date
  createId?: () => string
}

const NO_SESSION_MESSAGE = 'No wallet session is running.'

/** Every item ID a session refers to outside `itemChanges`. */
function referencedItemIds(checkpoints: readonly SessionCheckpoint[], trades: TradingPostTrades | null, crafts: readonly SessionCraft[]): number[] {
  return [
    ...checkpoints.flatMap((checkpoint) => Object.keys(checkpoint.itemDeltas ?? {}).map(Number)),
    ...(trades ? [...trades.purchases, ...trades.sales].map((trade) => trade.itemId) : []),
    ...crafts.flatMap((craft) => [craft.outputItemId, ...craft.ingredients.map((ingredient) => ingredient.itemId)])
  ]
}

export function createWalletSessionService(deps: Readonly<WalletSessionServiceDeps>): WalletSessionService {
  const {
    tradingPostService,
    resolveItemDetails,
    repository,
    loadItemValues,
    detectCrafts,
    now = () => new Date(),
    createId = randomUUID
  } = deps

  async function capture(active: Readonly<ActiveWalletSession>, accountId: string, force: boolean): Promise<CapturedState> {
    const previous = latestState(active)
    return captureSessionState(deps, accountId, {
      at: now().toISOString(),
      force,
      isTrackingItems: previous.items !== null,
      isTrackingTradingPost: active.tracksTradingPost,
      previous
    })
  }

  /** Names for every item involved, from the inventory index where possible and the item cache otherwise. */
  async function describerFor(index: InventoryIndex | null, itemIds: readonly number[]): Promise<(itemId: number) => ItemRef> {
    const known = new Map((index?.entries ?? []).map((entry) => [entry.itemId, entry]))
    const missing = [...new Set(itemIds)].filter((itemId) => !known.has(itemId))
    const resolved = missing.length > 0 ? await resolveItemDetails(missing) : new Map()
    return (itemId) => {
      const entry = known.get(itemId)
      return entry ? toItemRef(itemId, entry) : toItemRef(itemId, resolved.get(itemId))
    }
  }

  /** Trading Post trades are a bonus: without them buying shows as coin spent and items gained. */
  async function tradesFor(active: Readonly<ActiveWalletSession>, accountId: string, to: string): Promise<TradingPostTrades | null> {
    if (!active.tracksTradingPost || !tradingPostService) return null
    try {
      return await tradingPostService.getTrades(accountId, active.startedAt, to)
    } catch (error) {
      logger.warn('Could not read Trading Post trades for the play session', error)
      return null
    }
  }

  async function craftsFor(deltas: ReadonlyMap<number, number>, trades: TradingPostTrades | null): Promise<SessionCraft[]> {
    if (!detectCrafts || deltas.size === 0) return []
    const withoutPurchases = new Map(deltas)
    for (const [itemId, units] of tradedUnits(trades?.purchases ?? [])) {
      withoutPurchases.set(itemId, (withoutPurchases.get(itemId) ?? 0) - units)
    }
    return detectCrafts(withoutPurchases)
  }

  /** Valuing loot is a bonus: without prices the session still shows its currency and item changes. */
  async function valuesFor(itemIds: readonly number[]): Promise<ItemValues | undefined> {
    if (!loadItemValues || itemIds.length === 0) return undefined
    try {
      return await loadItemValues(itemIds)
    } catch (error) {
      logger.warn('Could not price session items', error)
      return undefined
    }
  }

  /** Everything a stopped session stores, or a preview shows, up to now. */
  async function resultSince(
    active: Readonly<ActiveWalletSession>,
    accountId: string,
    force: boolean
  ): Promise<SessionResult & { at: string }> {
    const end = await capture(active, accountId, force)
    const checkpoints = appendCheckpoint(checkpointsSoFar(active), toCheckpoint(latestState(active), end.snapshot))
    const trades = await tradesFor(active, accountId, end.snapshot.at)
    const start = active.startItems
    const endItems = end.snapshot.items
    const isTrackingItems = start !== null && endItems !== null
    const changedIds = isTrackingItems ? changedItemIds(start, endItems) : []
    const crafts = isTrackingItems ? await craftsFor(toDeltaMap(diffItemTotals(start, endItems)), trades) : []
    const changedSet = new Set(changedIds)
    const refIds = [...new Set(referencedItemIds(checkpoints, trades, crafts))].filter((itemId) => !changedSet.has(itemId))
    const describe = await describerFor(end.index, [...changedIds, ...refIds])
    const itemValues = isTrackingItems ? await valuesFor([...changedIds, ...refIds]) : undefined
    return {
      at: end.snapshot.at,
      changes: diffWallet(active.startBalances, end.currencies),
      itemChanges: isTrackingItems ? diffItemSnapshots(start, endItems, describe) : null,
      ...(itemValues ? { itemValues } : {}),
      checkpoints,
      trades,
      crafts,
      itemRefs: refIds.map(describe)
    }
  }

  async function requireActive(accountId: string): Promise<ActiveWalletSession> {
    const { active } = await repository.findByAccountId(accountId)
    if (!active) throw new Error(NO_SESSION_MESSAGE)
    return active
  }

  return {
    get: (accountId) => repository.findByAccountId(accountId),

    start: async (accountId) => {
      const current = await repository.findByAccountId(accountId)
      if (current.active) return current
      const startedAt = now().toISOString()
      const captured = await captureSessionState(deps, accountId, {
        at: startedAt,
        force: true,
        isTrackingItems: 'if-available',
        isTrackingTradingPost: true,
        previous: null
      })
      const { snapshot } = captured
      const active: ActiveWalletSession = {
        id: createId(),
        startedAt,
        startBalances: snapshot.balances,
        startItems: snapshot.items,
        tracksTradingPost: captured.hasTradingPost,
        checkpoints: [startCheckpoint(snapshot)],
        latest: snapshot
      }
      // Re-checked inside the update so a concurrent start keeps the first snapshot.
      return repository.update(accountId, (state) => (state.active ? state : { ...state, active }))
    },

    checkpoint: async (accountId) => {
      const current = await repository.findByAccountId(accountId)
      const active = current.active
      if (!active) return current
      const { snapshot } = await capture(active, accountId, true)
      const checkpoint = toCheckpoint(latestState(active), snapshot)
      // A stop or discard while capturing wins: the snapshot only lands on the session it was taken for.
      return repository.update(accountId, (state) =>
        state.active?.id === active.id
          ? {
              ...state,
              active: { ...state.active, checkpoints: appendCheckpoint(checkpointsSoFar(state.active), checkpoint), latest: snapshot }
            }
          : state
      )
    },

    preview: async (accountId, options = {}) => {
      const active = await requireActive(accountId)
      const { at, ...result } = await resultSince(active, accountId, options.force ?? false)
      return { fetchedAt: at, ...result }
    },

    stop: async (accountId) => {
      const active = await requireActive(accountId)
      const { at, ...result } = await resultSince(active, accountId, true)
      return repository.update(accountId, (state) => completeSession(state, result, at))
    },

    discard: (accountId) => repository.update(accountId, (state) => ({ ...state, active: null })),

    remove: (accountId, sessionId) =>
      repository.update(accountId, (state) => ({
        ...state,
        history: state.history.filter((session) => session.id !== sessionId)
      }))
  }
}
