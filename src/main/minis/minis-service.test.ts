import { describe, expect, it, vi } from 'vitest'
import { createMinisService } from '@main/minis/minis-service.ts'
import type { MiniAcquisitionData } from '@main/minis/mini-acquisitions.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-12-04T12:00:00.000Z')

const EARNED_ITEM = 100
const GEM_ITEM = 200
const TRADABLE_GEM_ITEM = 300
const TRADABLE_NO_SELLERS_ITEM = 400
const CANDY_CORN_ITEM = 500

function definition(id: number, name: string, itemId: number) {
  return { id, name, icon: `https://render.guildwars2.com/${id}.png`, order: id, item_id: itemId }
}

function quote(id: number, sellPrice: number) {
  return { id, buys: { unit_price: 1 }, sells: { unit_price: sellPrice } }
}

function buildService(now: () => Date = () => START) {
  const getMiniDefinitions = vi.fn(async () => [
    definition(1, 'Mini Rytlock', EARNED_ITEM),
    definition(2, 'Mini Llama', GEM_ITEM),
    definition(3, 'Mini Aetherblade Admiral', TRADABLE_GEM_ITEM),
    definition(4, 'Mini Bear Cub', TRADABLE_NO_SELLERS_ITEM)
  ])
  const getAccountMinis = vi.fn(async () => [2, 999])
  const getPrices = vi.fn(async (ids: readonly number[]) =>
    ids.includes(CANDY_CORN_ITEM)
      ? [quote(CANDY_CORN_ITEM, 25)]
      : [quote(TRADABLE_GEM_ITEM, 12_345), quote(TRADABLE_NO_SELLERS_ITEM, 0)]
  )
  const getGemStoreItemIds = vi.fn(async (): Promise<ReadonlySet<number>> => new Set([GEM_ITEM, TRADABLE_GEM_ITEM]))
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  const getAcquisitionData = vi.fn(
    async (): Promise<MiniAcquisitionData> => ({
      vendorOffers: [{ itemId: EARNED_ITEM, itemName: 'Mini Rytlock', costs: [{ name: 'Candy Corn Cob', amount: 10 }] }],
      forgeRecipes: [],
      itemIdsByName: new Map([['Candy Corn Cob', [CANDY_CORN_ITEM]]])
    })
  )
  const service = createMinisService({
    gw2Client: buildGw2Client({ getMiniDefinitions, getAccountMinis, getPrices }),
    getApiKey,
    getGemStoreItemIds,
    getAcquisitionData,
    now
  })
  return { service, getMiniDefinitions, getAccountMinis, getPrices, getGemStoreItemIds, getAcquisitionData }
}

describe('createMinisService', () => {
  it('test_getOverview_marksUnlockedMinisAndIgnoresUnknownIds', async () => {
    const { service } = buildService()

    const overview = await service.getOverview('a')

    expect(overview.fetchedAt).toBe(START.toISOString())
    expect(overview.minis.map((mini) => [mini.name, mini.isUnlocked])).toEqual([
      ['Mini Rytlock', false],
      ['Mini Llama', true],
      ['Mini Aetherblade Admiral', false],
      ['Mini Bear Cub', false]
    ])
  })

  it('test_getOverview_classifiesSourceWithTradingPostBeforeGemStore', async () => {
    const { service } = buildService()

    const overview = await service.getOverview('a')

    expect(overview.hasGemStoreData).toBe(true)
    expect(overview.minis.map((mini) => [mini.id, mini.source, mini.price])).toEqual([
      [1, 'earned', null],
      [2, 'gems', null],
      [3, 'gold', 12_345],
      [4, 'gold', null]
    ])
  })

  it('test_getOverview_wikiFails_stillLoadsWithoutGemStoreData', async () => {
    const { service, getGemStoreItemIds } = buildService()
    getGemStoreItemIds.mockRejectedValueOnce(new Error('Could not reach the Guild Wars 2 wiki.'))

    const overview = await service.getOverview('a')

    expect(overview.hasGemStoreData).toBe(false)
    expect(overview.minis.find((mini) => mini.id === 2)?.source).toBe('earned')
  })

  it('test_getOverview_wikiFailure_isRetriedOnNextLoad', async () => {
    const { service, getGemStoreItemIds } = buildService()
    getGemStoreItemIds.mockRejectedValueOnce(new Error('offline'))

    await service.getOverview('a')
    const overview = await service.getOverview('a', { force: true })

    expect(getGemStoreItemIds).toHaveBeenCalledTimes(2)
    expect(overview.hasGemStoreData).toBe(true)
  })

  it('test_getOverview_vendorOfferInItemCurrency_pricedAtTradingPost', async () => {
    const { service } = buildService()

    const overview = await service.getOverview('a')

    expect(overview.hasCostData).toBe(true)
    expect(overview.minis.find((mini) => mini.id === 1)?.costs).toEqual([{ method: 'vendor', copper: 250, other: [] }])
    expect(overview.minis.find((mini) => mini.id === 2)?.costs).toEqual([])
  })

  it('test_getOverview_costWikiFails_stillLoadsWithoutCosts', async () => {
    const { service, getAcquisitionData } = buildService()
    getAcquisitionData.mockRejectedValueOnce(new Error('offline'))

    const overview = await service.getOverview('a')

    expect(overview.hasCostData).toBe(false)
    expect(overview.hasGemStoreData).toBe(true)
    expect(overview.minis.every((mini) => mini.costs.length === 0)).toBe(true)
  })

  it('test_getOverview_withinTtl_isCached', async () => {
    const { service, getAccountMinis } = buildService()

    await service.getOverview('a')
    await service.getOverview('a')

    expect(getAccountMinis).toHaveBeenCalledTimes(1)
  })

  it('test_getOverview_force_refetchesUnlocksButNotCatalog', async () => {
    const { service, getAccountMinis, getMiniDefinitions, getGemStoreItemIds, getPrices } = buildService()

    await service.getOverview('a')
    await service.getOverview('a', { force: true })

    expect(getAccountMinis).toHaveBeenCalledTimes(2)
    expect(getMiniDefinitions).toHaveBeenCalledTimes(1)
    expect(getGemStoreItemIds).toHaveBeenCalledTimes(1)
    expect(getPrices).toHaveBeenCalledTimes(2)
  })

  it('test_getOverview_afterTtl_refetches', async () => {
    let now = START
    const { service, getAccountMinis } = buildService(() => now)

    await service.getOverview('a')
    now = new Date(START.getTime() + 6 * 60 * 1000)
    await service.getOverview('a')

    expect(getAccountMinis).toHaveBeenCalledTimes(2)
  })

  it('test_getOverview_apiFailure_rejects', async () => {
    const { service, getAccountMinis } = buildService()
    getAccountMinis.mockRejectedValueOnce(new Error('Invalid access token'))

    await expect(service.getOverview('a')).rejects.toThrow('Invalid access token')
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getAccountMinis } = buildService()

    await service.getOverview('a')
    service.clear('a')
    await service.getOverview('a')

    expect(getAccountMinis).toHaveBeenCalledTimes(2)
  })
})
