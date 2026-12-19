import { randomUUID } from 'node:crypto'
import { changedItemIds, diffItemSnapshots, toItemSnapshot } from '@shared/item-session.ts'
import type { ItemChanges, ItemSnapshot } from '@shared/item-session.ts'
import type { ItemValues } from '@shared/loot-value.ts'
import { completeSession, diffWallet, toBalances } from '@shared/wallet-session.ts'
import type { WalletSessionPreview, WalletSessionState } from '@shared/wallet-session.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'
import { toItemRef } from '@main/inventory/item-details-resolver.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import { logger } from '@main/logger.ts'
import type { ItemValueLoader } from '@main/prices/item-value-loader.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'

export interface WalletSessionService {
  get: (accountId: string) => Promise<WalletSessionState>
  /** Snapshots the wallet and items; does nothing when a session is already running. */
  start: (accountId: string) => Promise<WalletSessionState>
  /** Changes since the running session started; `force` bypasses the wallet and inventory caches. */
  preview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<WalletSessionPreview>
  /** Snapshots the wallet and items again and stores the difference as a completed session. */
  stop: (accountId: string) => Promise<WalletSessionState>
  /** Ends the running session without storing it. */
  discard: (accountId: string) => Promise<WalletSessionState>
  remove: (accountId: string, sessionId: string) => Promise<WalletSessionState>
}

interface WalletSessionServiceDeps {
  walletService: Pick<WalletService, 'getOverview'>
  inventoryService: Pick<InventoryService, 'getIndex'>
  /** Names items that left the account entirely, since the end snapshot no longer lists them. */
  resolveItemDetails: ItemDetailsResolver
  repository: WalletSessionRepository
  /** Prices for valuing loot; a session without values is still stored if this fails. */
  loadItemValues?: ItemValueLoader
  now?: () => Date
  createId?: () => string
}

const NO_SESSION_MESSAGE = 'No wallet session is running.'

export function createWalletSessionService({
  walletService,
  inventoryService,
  resolveItemDetails,
  repository,
  loadItemValues,
  now = () => new Date(),
  createId = randomUUID
}: Readonly<WalletSessionServiceDeps>): WalletSessionService {
  async function currentCurrencies(accountId: string, force: boolean) {
    return (await walletService.getOverview(accountId, { force })).currencies
  }

  /** Item tracking is a bonus: a key without inventory access still gets a wallet session. */
  async function startItems(accountId: string): Promise<ItemSnapshot | null> {
    try {
      return toItemSnapshot(await inventoryService.getIndex(accountId, { force: true }))
    } catch (error) {
      logger.warn('Starting session without item tracking', error)
      return null
    }
  }

  async function itemChangesSince(accountId: string, start: ItemSnapshot | null, force: boolean): Promise<ItemChanges | null> {
    if (!start) return null
    const index = await inventoryService.getIndex(accountId, { force })
    const end = toItemSnapshot(index)
    const known = new Map(index.entries.map((entry) => [entry.itemId, entry]))
    const missing = changedItemIds(start, end).filter((itemId) => !known.has(itemId))
    const resolved = missing.length > 0 ? await resolveItemDetails(missing) : new Map()
    return diffItemSnapshots(start, end, (itemId) => {
      const entry = known.get(itemId)
      return entry ? toItemRef(itemId, entry) : toItemRef(itemId, resolved.get(itemId))
    })
  }

  /** Valuing loot is a bonus: without prices the session still shows its currency and item changes. */
  async function valuesFor(itemChanges: ItemChanges | null): Promise<ItemValues | undefined> {
    if (!itemChanges || !loadItemValues) return undefined
    const itemIds = [...new Set([...itemChanges.inventory, ...itemChanges.materials].map((change) => change.itemId))]
    if (itemIds.length === 0) return undefined
    try {
      return await loadItemValues(itemIds)
    } catch (error) {
      logger.warn('Could not price session items', error)
      return undefined
    }
  }

  return {
    get: (accountId) => repository.findByAccountId(accountId),

    start: async (accountId) => {
      const current = await repository.findByAccountId(accountId)
      if (current.active) return current
      const [currencies, items] = await Promise.all([currentCurrencies(accountId, true), startItems(accountId)])
      const startBalances = toBalances(currencies)
      const startedAt = now().toISOString()
      // Re-checked inside the update so a concurrent start keeps the first snapshot.
      return repository.update(accountId, (state) =>
        state.active ? state : { ...state, active: { id: createId(), startedAt, startBalances, startItems: items } }
      )
    },

    preview: async (accountId, options = {}) => {
      const { active } = await repository.findByAccountId(accountId)
      if (!active) throw new Error(NO_SESSION_MESSAGE)
      const force = options.force ?? false
      const [currencies, itemChanges] = await Promise.all([
        currentCurrencies(accountId, force),
        itemChangesSince(accountId, active.startItems, force)
      ])
      const itemValues = await valuesFor(itemChanges)
      return {
        fetchedAt: now().toISOString(),
        changes: diffWallet(active.startBalances, currencies),
        itemChanges,
        ...(itemValues ? { itemValues } : {})
      }
    },

    stop: async (accountId) => {
      const { active } = await repository.findByAccountId(accountId)
      if (!active) throw new Error(NO_SESSION_MESSAGE)
      const [currencies, itemChanges] = await Promise.all([
        currentCurrencies(accountId, true),
        itemChangesSince(accountId, active.startItems, true)
      ])
      const endedAt = now().toISOString()
      const itemValues = await valuesFor(itemChanges)
      return repository.update(accountId, (state) => completeSession(state, currencies, itemChanges, endedAt, itemValues))
    },

    discard: (accountId) => repository.update(accountId, (state) => ({ ...state, active: null })),

    remove: (accountId, sessionId) =>
      repository.update(accountId, (state) => ({
        ...state,
        history: state.history.filter((session) => session.id !== sessionId)
      }))
  }
}
