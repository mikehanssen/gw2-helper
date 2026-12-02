import { describe, expect, it, vi } from 'vitest'
import type { TrackedIds } from '@shared/legendary/sets/index.ts'
import { createProgressService } from '@main/legendary/progress-service.ts'
import { VALID_API_KEY, buildBagSlot, buildEquipmentItem, buildGw2Character, buildGw2Client } from '@main/test-fixtures.ts'

const TRACKED: TrackedIds = {
  items: new Set([1, 2]),
  currencies: new Set([70]),
  achievements: new Set([2646]),
  masteries: new Set([37]),
  recipes: new Set([14079]),
  legendaries: new Set([80384])
}

const FIXED_NOW = new Date('2026-11-30T12:00:00.000Z')

function buildService(overrides: Parameters<typeof buildGw2Client>[0] = {}, now = () => FIXED_NOW) {
  const gw2Client = buildGw2Client(overrides)
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  return { service: createProgressService({ gw2Client, getApiKey, trackedIds: TRACKED, now }), getApiKey }
}

describe('createProgressService', () => {
  it('test_getSnapshot_itemsAcrossSources_sumsTrackedOnly', async () => {
    const { service } = buildService({
      getMaterials: async () => [
        { id: 1, category: 5, count: 10 },
        { id: 999, category: 5, count: 5 }
      ],
      getBank: async () => [{ id: 1, count: 2 }, null],
      getSharedInventory: async () => [null, { id: 2, count: 1 }],
      getCharacters: async () => [
        buildGw2Character({ name: 'A', bags: [{ id: 1, size: 2, inventory: [buildBagSlot(1, 3), null] }, null] }),
        buildGw2Character({ name: 'B', bags: null, equipment: [buildEquipmentItem(2), buildEquipmentItem(999)] })
      ]
    })

    await expect(service.getSnapshot('account-guid-1')).resolves.toMatchObject({ items: { '1': 15, '2': 2 } })
  })

  it('test_getSnapshot_accountProgress_isFilteredAndMapped', async () => {
    const { service } = buildService({
      getWallet: async () => [
        { id: 70, value: 42 },
        { id: 1, value: 100000 }
      ],
      getAccountAchievements: async () => [
        { id: 2646, current: 5, max: 18, done: false, bits: [0, 3] },
        { id: 1, done: true }
      ],
      getAccountMasteries: async () => [{ id: 37, level: 4 }, { id: 37 + 1, level: 2 }],
      getAccountRecipes: async () => [14079, 1],
      getLegendaryArmory: async () => [
        { id: 80384, count: 1 },
        { id: 5, count: 1 }
      ],
      getCharacters: async () => [
        buildGw2Character({ name: 'A', crafting: [{ discipline: 'Armorsmith', rating: 400, active: true }] }),
        buildGw2Character({ name: 'B', crafting: [{ discipline: 'Armorsmith', rating: 500, active: true }] })
      ]
    })

    await expect(service.getSnapshot('account-guid-1')).resolves.toEqual({
      fetchedAt: FIXED_NOW.toISOString(),
      items: {},
      currencies: { '70': 42 },
      achievements: { '2646': { current: 5, max: 18, done: false, bits: [0, 3] } },
      masteries: { '37': 4 },
      recipes: [14079],
      legendaries: [80384],
      crafting: { Armorsmith: 500 },
      endpoints: {
        materials: 'ok',
        bank: 'ok',
        inventory: 'ok',
        characters: 'ok',
        wallet: 'ok',
        achievements: 'ok',
        masteries: 'ok',
        recipes: 'ok',
        legendaryarmory: 'ok'
      }
    })
  })

  it('test_getSnapshot_masteryNotStarted_isOmitted', async () => {
    const { service } = buildService({ getAccountMasteries: async () => [{ id: 37 }] })

    await expect(service.getSnapshot('account-guid-1')).resolves.toMatchObject({ masteries: {} })
  })

  it('test_getSnapshot_withinTtl_usesCache', async () => {
    const { service, getApiKey } = buildService()

    await service.getSnapshot('account-guid-1')
    await service.getSnapshot('account-guid-1')

    expect(getApiKey).toHaveBeenCalledTimes(1)
  })

  it('test_getSnapshot_force_bypassesCache', async () => {
    const { service, getApiKey } = buildService()

    await service.getSnapshot('account-guid-1')
    await service.getSnapshot('account-guid-1', { force: true })

    expect(getApiKey).toHaveBeenCalledTimes(2)
  })

  it('test_getSnapshot_afterTtl_refetches', async () => {
    let now = FIXED_NOW
    const { service, getApiKey } = buildService({}, () => now)

    await service.getSnapshot('account-guid-1')
    now = new Date(FIXED_NOW.getTime() + 6 * 60 * 1000)
    await service.getSnapshot('account-guid-1')

    expect(getApiKey).toHaveBeenCalledTimes(2)
  })

  it('test_clear_dropsCachedSnapshot', async () => {
    const { service, getApiKey } = buildService()

    await service.getSnapshot('account-guid-1')
    service.clear('account-guid-1')
    await service.getSnapshot('account-guid-1')

    expect(getApiKey).toHaveBeenCalledTimes(2)
  })

  it('test_getSnapshot_endpointRecovers_nextCallRefetchesIt', async () => {
    const getWallet = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue([{ id: 70, value: 5 }])
    const { service } = buildService({ getWallet })

    await expect(service.getSnapshot('account-guid-1')).resolves.toMatchObject({ endpoints: { wallet: 'error' } })
    await expect(service.getSnapshot('account-guid-1')).resolves.toMatchObject({
      currencies: { '70': 5 },
      endpoints: { wallet: 'ok' }
    })
  })

  it('test_getSnapshot_freshFetch_callsOnSnapshotButCacheHitDoesNot', async () => {
    const onSnapshot = vi.fn(async () => undefined)
    const service = createProgressService({
      gw2Client: buildGw2Client(),
      getApiKey: async () => VALID_API_KEY,
      onSnapshot,
      trackedIds: TRACKED,
      now: () => FIXED_NOW
    })

    await service.getSnapshot('account-guid-1')
    await service.getSnapshot('account-guid-1')

    expect(onSnapshot).toHaveBeenCalledTimes(1)
  })

  it('test_getSnapshot_onSnapshotFails_stillReturnsSnapshot', async () => {
    const service = createProgressService({
      gw2Client: buildGw2Client(),
      getApiKey: async () => VALID_API_KEY,
      onSnapshot: async () => {
        throw new Error('disk full')
      },
      trackedIds: TRACKED,
      now: () => FIXED_NOW
    })

    await expect(service.getSnapshot('account-guid-1')).resolves.toMatchObject({ fetchedAt: FIXED_NOW.toISOString() })
  })

  it('test_getSnapshot_oneEndpointFails_keepsOtherDataAndMarksIt', async () => {
    const { service } = buildService({
      getWallet: async () => {
        throw new Error('wallet down')
      },
      getMaterials: async () => [{ id: 1, category: 5, count: 4 }]
    })

    const snapshot = await service.getSnapshot('account-guid-1')

    expect(snapshot.items).toEqual({ '1': 4 })
    expect(snapshot.endpoints).toMatchObject({ wallet: 'error', materials: 'ok' })
  })

  it('test_getSnapshot_partial_isNotCachedOrRecorded', async () => {
    const onSnapshot = vi.fn(async () => undefined)
    const getApiKey = vi.fn(async () => VALID_API_KEY)
    const service = createProgressService({
      gw2Client: buildGw2Client({
        getBank: async () => {
          throw new Error('bank down')
        }
      }),
      getApiKey,
      onSnapshot,
      trackedIds: TRACKED,
      now: () => FIXED_NOW
    })

    await service.getSnapshot('account-guid-1')
    await service.getSnapshot('account-guid-1')

    expect(getApiKey).toHaveBeenCalledTimes(2)
    expect(onSnapshot).not.toHaveBeenCalled()
  })

  it('test_getSnapshot_allEndpointsFail_rejects', async () => {
    const fail = async () => {
      throw new Error('offline')
    }
    const { service } = buildService({
      getMaterials: fail,
      getBank: fail,
      getSharedInventory: fail,
      getCharacters: fail,
      getWallet: fail,
      getAccountAchievements: fail,
      getAccountMasteries: fail,
      getAccountRecipes: fail,
      getLegendaryArmory: fail
    })

    await expect(service.getSnapshot('account-guid-1')).rejects.toThrow('offline')
  })
})

