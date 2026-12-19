import { describe, expect, it, vi } from 'vitest'
import { createItemPriceService } from '@main/prices/item-price-service.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-12-19T10:00:00.000Z')
const TTL_MS = 15 * 60 * 1000

function quote(id: number, buy: number, sell: number) {
  return { id, buys: { unit_price: buy }, sells: { unit_price: sell } }
}

describe('createItemPriceService', () => {
  function buildService() {
    let now = START
    const getPrices = vi.fn(async (ids: readonly number[]) => ids.filter((id) => id !== 3).map((id) => quote(id, id * 10, id * 20)))
    const service = createItemPriceService({ gw2Client: buildGw2Client({ getPrices }), cacheTtlMs: TTL_MS, now: () => now })
    return { service, getPrices, advance: (ms: number) => (now = new Date(now.getTime() + ms)) }
  }

  it('test_getPrices_mapsBuyAndSell_omitsUntradable', async () => {
    const { service } = buildService()

    const prices = await service.getPrices([1, 2, 3, 2])

    expect([...prices]).toEqual([
      [1, { buy: 10, sell: 20 }],
      [2, { buy: 20, sell: 40 }]
    ])
  })

  it('test_getPrices_withinTtl_onlyFetchesUnknownIds', async () => {
    const { service, getPrices } = buildService()
    await service.getPrices([1, 3])

    const prices = await service.getPrices([1, 3, 4])

    expect(getPrices).toHaveBeenLastCalledWith([4])
    expect([...prices.keys()]).toEqual([1, 4])
  })

  it('test_getPrices_afterTtl_refetches', async () => {
    const { service, getPrices, advance } = buildService()
    await service.getPrices([1])
    advance(TTL_MS)

    await service.getPrices([1])

    expect(getPrices).toHaveBeenCalledTimes(2)
  })

  it('test_getPrices_allCached_noRequest', async () => {
    const { service, getPrices } = buildService()
    await service.getPrices([1])

    await service.getPrices([1])
    await service.getPrices([])

    expect(getPrices).toHaveBeenCalledTimes(1)
  })

  it('test_getPrices_apiFails_rejectsAndCachesNothing', async () => {
    const getPrices = vi.fn<(ids: readonly number[]) => Promise<ReturnType<typeof quote>[]>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce([quote(1, 5, 6)])
    const service = createItemPriceService({ gw2Client: buildGw2Client({ getPrices }), now: () => START })

    await expect(service.getPrices([1])).rejects.toThrow('boom')
    await expect(service.getPrices([1])).resolves.toEqual(new Map([[1, { buy: 5, sell: 6 }]]))
  })
})
