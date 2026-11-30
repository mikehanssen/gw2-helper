import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFileItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { createMaterialStorageService } from '@main/materials/material-storage-service.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const NOW = new Date('2026-11-30T12:00:00.000Z')
const BASIC = 5
const RARE = 37
const ECTO = 19721
const CLOVER = 19675
const IRON = 19699

describe('createMaterialStorageService', () => {
  let directory: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  function buildClient(overrides: Partial<Gw2Client> = {}): Gw2Client {
    return buildGw2Client({
      getMaterials: async () => [
        { id: CLOVER, category: RARE, count: 0 },
        { id: ECTO, category: RARE, count: 412 },
        { id: IRON, category: BASIC, count: 250 }
      ],
      getMaterialCategories: vi.fn(async () => [
        { id: RARE, name: 'Rare Crafting Materials', items: [ECTO, CLOVER], order: 2 },
        { id: BASIC, name: 'Basic Crafting Materials', items: [IRON], order: 0 }
      ]),
      getItems: async (ids: readonly number[]) =>
        ids.flatMap((id) =>
          id === ECTO
            ? [{ id, name: 'Glob of Ectoplasm', icon: 'https://render.guildwars2.com/ecto.png', rarity: 'Exotic' }]
            : id === IRON
              ? [{ id, name: 'Iron Ore', rarity: 'Basic' }]
              : []
        ),
      ...overrides
    })
  }

  function buildService(gw2Client: Gw2Client) {
    const getApiKey = vi.fn(async () => VALID_API_KEY)
    const service = createMaterialStorageService({
      gw2Client,
      getApiKey,
      itemDetails: createFileItemDetailsRepository(join(directory, 'item-details-cache.json')),
      now: () => NOW
    })
    return { service, getApiKey }
  }

  it('test_getStorage_groupsByCategoryInGameOrder', async () => {
    const { service } = buildService(buildClient())

    const storage = await service.getStorage('a')

    expect(storage.fetchedAt).toBe(NOW.toISOString())
    expect(storage.categories.map((category) => category.name)).toEqual([
      'Basic Crafting Materials',
      'Rare Crafting Materials'
    ])
    expect(storage.categories[1]?.slots.map((slot) => slot.itemId)).toEqual([ECTO, CLOVER])
  })

  it('test_getStorage_emptyAndUnknownSlots_areKept', async () => {
    const { service } = buildService(buildClient())

    const rare = (await service.getStorage('a')).categories[1]

    expect(rare?.slots[0]).toEqual({
      itemId: ECTO,
      name: 'Glob of Ectoplasm',
      icon: 'https://render.guildwars2.com/ecto.png',
      rarity: 'Exotic',
      count: 412
    })
    expect(rare?.slots[1]).toEqual({ itemId: CLOVER, name: `Unknown item #${CLOVER}`, icon: null, rarity: null, count: 0 })
  })

  it('test_getStorage_undescribedCategory_isListedLast', async () => {
    const { service } = buildService(
      buildClient({ getMaterials: async () => [{ id: 1, category: 99, count: 3 }, { id: IRON, category: BASIC, count: 1 }] })
    )

    const storage = await service.getStorage('a')

    expect(storage.categories.map((category) => category.name)).toEqual(['Basic Crafting Materials', 'Category #99'])
  })

  it('test_getStorage_categories_areFetchedOncePerLaunch', async () => {
    const client = buildClient()
    const { service } = buildService(client)

    await service.getStorage('a')
    await service.getStorage('a')

    expect(client.getMaterialCategories).toHaveBeenCalledTimes(1)
  })

  it('test_getStorage_categoriesFailure_isRetriedNextTime', async () => {
    const getMaterialCategories = vi
      .fn<Gw2Client['getMaterialCategories']>()
      .mockRejectedValueOnce(new Error('categories down'))
      .mockResolvedValue([])
    const { service } = buildService(buildClient({ getMaterialCategories }))

    await expect(service.getStorage('a')).rejects.toThrow('categories down')
    await expect(service.getStorage('a')).resolves.toMatchObject({ categories: [{ name: `Category #${RARE}` }, { name: `Category #${BASIC}` }] })
    expect(getMaterialCategories).toHaveBeenCalledTimes(2)
  })
})
