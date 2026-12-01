import { describe, expect, it, vi } from 'vitest'
import type { AchievementCatalog } from '@shared/achievements.ts'
import type { AchievementCatalogRepository } from '@main/achievements/achievement-catalog-repository.ts'
import { createAchievementService } from '@main/achievements/achievement-service.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import type { ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { VALID_API_KEY, buildAchievementDefinition, buildGw2Account, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-12-01T12:00:00.000Z')
const HOUR_MS = 60 * 60 * 1000

function buildMemoryCatalogRepository(initial: AchievementCatalog | null = null) {
  let stored = initial
  const repository: AchievementCatalogRepository = {
    find: vi.fn(async () => stored),
    save: vi.fn(async (catalog) => {
      stored = { ...catalog }
    })
  }
  return repository
}

const emptyItemDetails: ItemDetailsRepository = { findMany: async () => new Map(), saveMany: async () => undefined }

function buildCatalogClient(overrides: Partial<Gw2Client> = {}) {
  const getAchievements = vi.fn(async (ids: readonly number[]) =>
    ids.map((id) =>
      buildAchievementDefinition({
        id,
        bits: [
          { type: 'Text', text: 'Do a thing' },
          { type: 'Item', id: 100, text: '' },
          { type: 'Skin', id: 200 },
          { type: 'Minipet', id: 300 }
        ]
      })
    )
  )
  return {
    getAchievements,
    client: buildGw2Client({
      getAchievementGroups: async () => [{ id: 'g', name: 'General', description: '', order: 1, categories: [1] }],
      getAchievementCategories: async () => [
        { id: 1, name: 'Slayer', description: '', order: 1, achievements: [10, 11] },
        { id: 2, name: 'Also slayer', description: '', order: 2, achievements: [11] }
      ],
      getAchievements,
      ...overrides
    })
  }
}

function buildService(options: { client?: Gw2Client; repository?: AchievementCatalogRepository; now?: () => Date } = {}) {
  const repository = options.repository ?? buildMemoryCatalogRepository()
  const service = createAchievementService({
    gw2Client: options.client ?? buildCatalogClient().client,
    getApiKey: async () => VALID_API_KEY,
    catalogRepository: repository,
    itemDetails: emptyItemDetails,
    now: options.now ?? (() => START)
  })
  return { service, repository }
}

describe('createAchievementService', () => {
  it('test_getCatalog_firstLoad_downloadsUniqueIdsAndPersists', async () => {
    const { client, getAchievements } = buildCatalogClient()
    const { service, repository } = buildService({ client })

    const catalog = await service.getCatalog()

    expect(getAchievements).toHaveBeenCalledWith([10, 11])
    expect(catalog.isStale).toBe(false)
    expect(catalog.groups).toEqual([{ id: 'g', name: 'General', order: 1, categoryIds: [1] }])
    expect(catalog.achievements[0]?.bits.slice(0, 2)).toEqual([
      { type: 'Text', id: null, text: 'Do a thing' },
      { type: 'Item', id: 100, text: null }
    ])
    expect(repository.save).toHaveBeenCalledTimes(1)
  })

  it('test_getCatalog_concurrentCalls_downloadOnce', async () => {
    const { client, getAchievements } = buildCatalogClient()
    const { service } = buildService({ client })

    await Promise.all([service.getCatalog(), service.getCatalog()])

    expect(getAchievements).toHaveBeenCalledTimes(1)
  })

  it('test_getCatalog_freshOnDisk_skipsDownload', async () => {
    const { service: seed, repository } = buildService()
    await seed.getCatalog()
    const { client, getAchievements } = buildCatalogClient()

    const { service } = buildService({ client, repository })
    await service.getCatalog()

    expect(getAchievements).not.toHaveBeenCalled()
  })

  it('test_getCatalog_expiredAndRefreshFails_servesStaleCopy', async () => {
    const { service: seed, repository } = buildService()
    await seed.getCatalog()
    const failing = buildCatalogClient({
      getAchievementGroups: async () => {
        throw new Gw2ApiError('Could not reach the Guild Wars 2 API.', null)
      }
    })

    const { service } = buildService({ client: failing.client, repository, now: () => new Date(START.getTime() + 25 * HOUR_MS) })

    await expect(service.getCatalog()).resolves.toMatchObject({ isStale: true, fetchedAt: START.toISOString() })
  })

  it('test_getCatalog_noCacheAndDownloadFails_throws', async () => {
    const { client } = buildCatalogClient({
      getAchievementCategories: async () => {
        throw new Gw2ApiError('Could not reach the Guild Wars 2 API.', null)
      }
    })

    await expect(buildService({ client }).service.getCatalog()).rejects.toBeInstanceOf(Gw2ApiError)
  })

  it('test_getProgress_mapsEntriesAndDailyAp_andCaches', async () => {
    const getAccountAchievements = vi.fn(async () => [
      { id: 10, done: false, current: 2, max: 5, bits: [1] },
      { id: 11, done: true, repeated: 3, unlocked: false }
    ])
    const client = buildGw2Client({
      getAccountAchievements,
      getAccount: async () => ({ ...buildGw2Account(), daily_ap: 9000, monthly_ap: 500 })
    })
    const { service } = buildService({ client })

    const progress = await service.getProgress('account-1')
    await service.getProgress('account-1')

    expect(progress).toMatchObject({ dailyAp: 9000, monthlyAp: 500 })
    expect(progress.entries).toEqual([
      { id: 10, current: 2, max: 5, isDone: false, bits: [1], repeated: 0, isUnlocked: true },
      { id: 11, current: null, max: null, isDone: true, bits: [], repeated: 3, isUnlocked: false }
    ])
    expect(getAccountAchievements).toHaveBeenCalledTimes(1)
  })

  it('test_getProgress_forceOrClear_refetches', async () => {
    const getAccountAchievements = vi.fn(async () => [])
    const { service } = buildService({ client: buildGw2Client({ getAccountAchievements }) })

    await service.getProgress('account-1')
    await service.getProgress('account-1', { force: true })
    service.clear('account-1')
    await service.getProgress('account-1')

    expect(getAccountAchievements).toHaveBeenCalledTimes(3)
  })

  it('test_getObjectiveNames_resolvesItemsSkinsAndMinisByBitIndex', async () => {
    const { client } = buildCatalogClient({
      getItems: async () => [{ id: 100, name: 'Mystic Coin', icon: 'item.png' }],
      getSkins: async () => [{ id: 200, name: 'Shiny Skin', icon: 'skin.png' }],
      getMinis: async () => [{ id: 300, name: 'Mini Pet' }]
    })
    const { service } = buildService({ client })

    await expect(service.getObjectiveNames(10)).resolves.toEqual({
      '1': { name: 'Mystic Coin', icon: 'item.png' },
      '2': { name: 'Shiny Skin', icon: 'skin.png' },
      '3': { name: 'Mini Pet', icon: null }
    })
  })

  it('test_getObjectiveNames_unknownAchievement_returnsEmpty', async () => {
    await expect(buildService().service.getObjectiveNames(999)).resolves.toEqual({})
  })
})
