import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFileInventoryCacheRepository } from '@main/inventory/inventory-cache-repository.ts'
import { createInventoryService } from '@main/inventory/inventory-service.ts'
import { createFileItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { Gw2NetworkError } from '@main/gw2/gw2-client.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import {
  VALID_API_KEY,
  buildBagSlot,
  buildEquipmentItem,
  buildGw2Character,
  buildGw2Client,
  createTempDirectory,
  removeTempDirectory
} from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')
const ECTO = 19721
const CLOVER = 19675

describe('createInventoryService', () => {
  let directory: string
  let now: Date

  beforeEach(async () => {
    directory = await createTempDirectory()
    now = START
  })

  afterEach(async () => {
    await removeTempDirectory(directory)
  })

  function buildClient(overrides: Partial<Gw2Client> = {}): Gw2Client {
    return buildGw2Client({
      getMaterials: async () => [{ id: ECTO, category: 37, count: 250 }],
      getBank: async () => [{ id: ECTO, count: 10 }, null, { id: CLOVER, count: 2 }],
      getSharedInventory: async () => [null, { id: CLOVER, count: 1 }],
      getCharacters: async () => [
        buildGw2Character({
          name: 'Test Ranger',
          bags: [{ id: 1, size: 2, inventory: [buildBagSlot(ECTO, 3), buildBagSlot(ECTO, 2)] }]
        }),
        buildGw2Character({ name: 'Test Guardian', bags: null, equipment: [buildEquipmentItem(80387)] })
      ],
      getItems: vi.fn(async (ids: readonly number[]) =>
        ids.flatMap((id) =>
          id === ECTO
            ? [{ id, name: 'Glob of Ectoplasm', icon: 'https://render.guildwars2.com/ecto.png', rarity: 'Exotic' }]
            : id === CLOVER
              ? [{ id, name: 'Mystic Clover', rarity: 'Rare' }]
              : []
        )
      ),
      ...overrides
    })
  }

  function buildService(gw2Client: Gw2Client) {
    const getApiKey = vi.fn(async () => VALID_API_KEY)
    const service = createInventoryService({
      gw2Client,
      getApiKey,
      cache: createFileInventoryCacheRepository(join(directory, 'inventory-cache.json')),
      itemDetails: createFileItemDetailsRepository(join(directory, 'item-details-cache.json')),
      now: () => now
    })
    return { service, getApiKey }
  }

  it('test_getIndex_aggregatesEveryStorageWithLocations', async () => {
    const { service } = buildService(buildClient())

    const index = await service.getIndex('a')
    const ecto = index.entries.find((entry) => entry.itemId === ECTO)

    expect(ecto).toMatchObject({ name: 'Glob of Ectoplasm', rarity: 'Exotic', total: 265 })
    expect(ecto?.locations).toEqual([
      { kind: 'materials', character: null, count: 250 },
      { kind: 'bank', character: null, count: 10 },
      { kind: 'character', character: 'Test Ranger', count: 5 }
    ])
    expect(index.entries.find((entry) => entry.itemId === CLOVER)?.locations).toEqual([
      { kind: 'bank', character: null, count: 2 },
      { kind: 'shared', character: null, count: 1 }
    ])
  })

  it('test_getIndex_equippedAndUnknownItems_areIncluded', async () => {
    const { service } = buildService(buildClient())

    const equipped = (await service.getIndex('a')).entries.find((entry) => entry.itemId === 80387)

    expect(equipped).toMatchObject({
      name: 'Unknown item #80387',
      locations: [{ kind: 'equipped', character: 'Test Guardian', count: 1 }]
    })
  })

  it('test_getIndex_withinFifteenMinutes_usesCacheAcrossInstances', async () => {
    const first = buildService(buildClient())
    await first.service.getIndex('a')

    now = new Date(START.getTime() + 14 * 60 * 1000)
    const second = buildService(buildClient())
    await second.service.getIndex('a')

    expect(second.getApiKey).not.toHaveBeenCalled()
  })

  it('test_getIndex_afterFifteenMinutes_rebuilds', async () => {
    const { service, getApiKey } = buildService(buildClient())
    await service.getIndex('a')

    now = new Date(START.getTime() + 15 * 60 * 1000)
    const index = await service.getIndex('a')

    expect(getApiKey).toHaveBeenCalledTimes(2)
    expect(index.fetchedAt).toBe(now.toISOString())
  })

  it('test_getIndex_force_rebuildsFreshCache', async () => {
    const { service, getApiKey } = buildService(buildClient())
    await service.getIndex('a')

    await service.getIndex('a', { force: true })

    expect(getApiKey).toHaveBeenCalledTimes(2)
  })

  it('test_getIndex_concurrentRebuilds_shareOneFetch', async () => {
    const getMaterials = vi.fn(async () => [{ id: ECTO, category: 37, count: 1 }])
    const { service } = buildService(buildClient({ getMaterials }))

    await Promise.all([service.getIndex('a', { force: true }), service.getIndex('a', { force: true })])

    expect(getMaterials).toHaveBeenCalledTimes(1)
  })

  it('test_getIndex_itemNames_areFetchedOnceAndKept', async () => {
    const client = buildClient()
    const { service } = buildService(client)
    await service.getIndex('a')

    await service.getIndex('a', { force: true })

    // Second build only asks for the ID the API did not know the first time.
    expect(vi.mocked(client.getItems).mock.calls[1]?.[0]).toEqual([80387])
  })

  it('test_getIndex_apiFailure_rejectsAndKeepsOldCache', async () => {
    const { service } = buildService(buildClient())
    const original = await service.getIndex('a')
    now = new Date(START.getTime() + 20 * 60 * 1000)
    const failing = buildService(
      buildClient({
        getBank: async () => {
          throw new Error('bank down')
        }
      })
    )

    await expect(failing.service.getIndex('a')).rejects.toThrow('bank down')
    now = START
    await expect(failing.service.getIndex('a')).resolves.toEqual(original)
  })

  it('test_getIndex_apiUnreachable_returnsStaleCache', async () => {
    const { service } = buildService(buildClient())
    const original = await service.getIndex('a')
    now = new Date(START.getTime() + 3 * 24 * 60 * 60 * 1000)
    const offline = buildService(
      buildClient({
        getBank: async () => {
          throw new Gw2NetworkError()
        }
      })
    )

    await expect(offline.service.getIndex('a')).resolves.toEqual(original)
  })

  it('test_getIndex_apiUnreachableWithoutCache_rejects', async () => {
    const offline = buildService(
      buildClient({
        getBank: async () => {
          throw new Gw2NetworkError()
        }
      })
    )

    await expect(offline.service.getIndex('a')).rejects.toBeInstanceOf(Gw2NetworkError)
  })
})
