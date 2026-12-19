import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { InventoryIndex } from '@shared/inventory.ts'
import type { WalletCurrency } from '@shared/wallet.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'
import { createWalletSessionService } from '@main/wallet/wallet-session-service.ts'

const ACCOUNT_ID = 'account-1'
const START = new Date('2026-12-18T10:00:00.000Z')
const END = new Date('2026-12-18T11:30:00.000Z')

function coin(amount: number): WalletCurrency {
  return { id: 1, name: 'Coin', description: '', icon: 'coin.png', order: 0, amount }
}

function inventoryIndex(stacks: Readonly<Record<number, { bags?: number; materials?: number }>>): InventoryIndex {
  return {
    fetchedAt: START.toISOString(),
    entries: Object.entries(stacks).map(([itemId, { bags = 0, materials = 0 }]) => ({
      itemId: Number(itemId),
      name: `Item ${itemId}`,
      icon: `item-${itemId}.png`,
      rarity: 'Basic',
      total: bags + materials,
      locations: [
        ...(bags > 0 ? [{ kind: 'character' as const, character: 'Test Char', count: bags }] : []),
        ...(materials > 0 ? [{ kind: 'materials' as const, character: null, count: materials }] : [])
      ]
    }))
  }
}

describe('createWalletSessionService', () => {
  let stored: WalletSessionState
  let repository: WalletSessionRepository
  let balance: number
  let index: InventoryIndex
  const getOverview = vi.fn()
  const getIndex = vi.fn()
  const resolveItemDetails = vi.fn()

  beforeEach(() => {
    stored = EMPTY_WALLET_SESSION_STATE
    balance = 1_000
    getOverview.mockReset()
    getOverview.mockImplementation(async () => ({ fetchedAt: START.toISOString(), currencies: [coin(balance)] }))
    index = inventoryIndex({ 10: { bags: 2, materials: 50 }, 20: { bags: 1 } })
    getIndex.mockReset()
    getIndex.mockImplementation(async () => index)
    resolveItemDetails.mockReset()
    resolveItemDetails.mockImplementation(async (ids: number[]) => new Map(ids.map((id) => [id, { name: `Gone ${id}`, icon: null, rarity: 'Rare' }])))
    repository = {
      findByAccountId: vi.fn(async () => stored),
      update: vi.fn(async (_accountId, updater) => {
        stored = updater(stored)
        return stored
      }),
      delete: vi.fn(async () => undefined)
    }
  })

  function createService(now: Date, loadItemValues?: Parameters<typeof createWalletSessionService>[0]['loadItemValues']) {
    return createWalletSessionService({
      walletService: { getOverview },
      inventoryService: { getIndex },
      resolveItemDetails,
      repository,
      loadItemValues,
      now: () => now,
      createId: () => 'session-1'
    })
  }

  it('test_start_noSession_snapshotsFreshWallet', async () => {
    const state = await createService(START).start(ACCOUNT_ID)

    expect(getOverview).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
    expect(getIndex).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
    expect(state.active).toEqual({
      id: 'session-1',
      startedAt: START.toISOString(),
      startBalances: { '1': 1_000 },
      startItems: { inventory: { '10': 2, '20': 1 }, materials: { '10': 50 } }
    })
  })

  it('test_start_inventoryUnavailable_startsWithoutItemTracking', async () => {
    getIndex.mockRejectedValue(new Error('Missing inventories permission'))

    const state = await createService(START).start(ACCOUNT_ID)

    expect(state.active).toMatchObject({ startBalances: { '1': 1_000 }, startItems: null })
  })

  it('test_start_sessionRunning_keepsExistingSnapshot', async () => {
    await createService(START).start(ACCOUNT_ID)
    balance = 5_000

    const state = await createService(END).start(ACCOUNT_ID)

    expect(state.active?.startBalances).toEqual({ '1': 1_000 })
    expect(getOverview).toHaveBeenCalledTimes(1)
  })

  it('test_stop_sessionRunning_storesChanges', async () => {
    await createService(START).start(ACCOUNT_ID)
    balance = 1_250

    const state = await createService(END).stop(ACCOUNT_ID)

    expect(state.active).toBeNull()
    expect(state.history).toEqual([
      {
        id: 'session-1',
        startedAt: START.toISOString(),
        endedAt: END.toISOString(),
        changes: [{ id: 1, name: 'Coin', icon: 'coin.png', before: 1_000, after: 1_250 }],
        itemChanges: { inventory: [], materials: [] }
      }
    ])
  })

  it('test_stop_itemsChanged_storesInventoryAndMaterialChanges', async () => {
    await createService(START).start(ACCOUNT_ID)
    index = inventoryIndex({ 10: { materials: 52 }, 30: { bags: 4 } })

    const state = await createService(END).stop(ACCOUNT_ID)

    expect(resolveItemDetails).toHaveBeenCalledWith([20])
    expect(state.history[0]?.itemChanges).toEqual({
      inventory: [
        { itemId: 30, name: 'Item 30', icon: 'item-30.png', rarity: 'Basic', before: 0, after: 4 },
        { itemId: 20, name: 'Gone 20', icon: null, rarity: 'Rare', before: 1, after: 0 },
        { itemId: 10, name: 'Item 10', icon: 'item-10.png', rarity: 'Basic', before: 2, after: 0 }
      ],
      materials: [{ itemId: 10, name: 'Item 10', icon: 'item-10.png', rarity: 'Basic', before: 50, after: 52 }]
    })
  })

  it('test_stop_itemsChanged_snapshotsItemValues', async () => {
    await createService(START).start(ACCOUNT_ID)
    index = inventoryIndex({ 10: { bags: 2, materials: 50 }, 20: { bags: 3 } })
    const value = { buy: 10, sell: 12, vendorValue: 1, flags: [] }
    const loadItemValues = vi.fn(async () => ({ '20': value }))

    const state = await createService(END, loadItemValues).stop(ACCOUNT_ID)

    expect(loadItemValues).toHaveBeenCalledWith([20])
    expect(state.history[0]?.itemValues).toEqual({ '20': value })
  })

  it('test_stop_pricesUnavailable_storesSessionWithoutValues', async () => {
    await createService(START).start(ACCOUNT_ID)
    index = inventoryIndex({ 10: { bags: 2, materials: 50 }, 20: { bags: 3 } })
    const loadItemValues = vi.fn(async () => {
      throw new Error('Trading Post unavailable')
    })

    const state = await createService(END, loadItemValues).stop(ACCOUNT_ID)

    expect(state.history[0]?.itemChanges?.inventory).toHaveLength(1)
    expect(state.history[0]).not.toHaveProperty('itemValues')
  })

  it('test_stop_itemsUntrackedAtStart_skipsInventoryFetch', async () => {
    getIndex.mockRejectedValueOnce(new Error('Missing inventories permission'))
    await createService(START).start(ACCOUNT_ID)

    const state = await createService(END).stop(ACCOUNT_ID)

    expect(getIndex).toHaveBeenCalledTimes(1)
    expect(state.history[0]?.itemChanges).toBeNull()
  })

  it('test_preview_sessionRunning_returnsChangesWithoutStoring', async () => {
    await createService(START).start(ACCOUNT_ID)
    balance = 900
    index = inventoryIndex({ 10: { bags: 3, materials: 50 }, 20: { bags: 1 } })

    const preview = await createService(END).preview(ACCOUNT_ID)

    expect(getOverview).toHaveBeenLastCalledWith(ACCOUNT_ID, { force: false })
    expect(getIndex).toHaveBeenLastCalledWith(ACCOUNT_ID, { force: false })
    expect(preview).toEqual({
      fetchedAt: END.toISOString(),
      changes: [{ id: 1, name: 'Coin', icon: 'coin.png', before: 1_000, after: 900 }],
      itemChanges: {
        inventory: [{ itemId: 10, name: 'Item 10', icon: 'item-10.png', rarity: 'Basic', before: 2, after: 3 }],
        materials: []
      }
    })
    expect(stored.active).not.toBeNull()
  })

  it('test_preview_noSession_throws', async () => {
    await expect(createService(END).preview(ACCOUNT_ID)).rejects.toThrow('No wallet session is running.')
  })

  it('test_stop_noSession_throwsWithoutFetching', async () => {
    await expect(createService(END).stop(ACCOUNT_ID)).rejects.toThrow('No wallet session is running.')
    expect(getOverview).not.toHaveBeenCalled()
  })

  it('test_discard_sessionRunning_clearsWithoutStoring', async () => {
    await createService(START).start(ACCOUNT_ID)

    await expect(createService(END).discard(ACCOUNT_ID)).resolves.toEqual(EMPTY_WALLET_SESSION_STATE)
  })

  it('test_remove_storedSession_dropsOnlyThatSession', async () => {
    const session = { id: 'keep', startedAt: START.toISOString(), endedAt: END.toISOString(), changes: [], itemChanges: null }
    stored = { active: null, history: [{ ...session, id: 'drop' }, session] }

    const state = await createService(END).remove(ACCOUNT_ID, 'drop')

    expect(state.history).toEqual([session])
  })
})
