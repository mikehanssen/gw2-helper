import { describe, expect, it, vi } from 'vitest'
import { createPriceService } from '@main/legendary/price-service.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'

const FIXED_NOW = new Date('2026-11-30T12:00:00.000Z')

describe('createPriceService', () => {
  it('test_getPrices_mapsSellPricesAndCaches', async () => {
    const getPrices = vi.fn(async () => [{ id: 19721, buys: { unit_price: 1700 }, sells: { unit_price: 1800 } }])
    const service = createPriceService({ gw2Client: buildGw2Client({ getPrices }), itemIds: [19721], now: () => FIXED_NOW })

    await expect(service.getPrices()).resolves.toEqual({ '19721': 1800 })
    await service.getPrices()

    expect(getPrices).toHaveBeenCalledTimes(1)
  })

  it('test_getPrices_afterTtl_refetches', async () => {
    let now = FIXED_NOW
    const getPrices = vi.fn(async () => [])
    const service = createPriceService({ gw2Client: buildGw2Client({ getPrices }), now: () => now })

    await service.getPrices()
    now = new Date(FIXED_NOW.getTime() + 16 * 60 * 1000)
    await service.getPrices()

    expect(getPrices).toHaveBeenCalledTimes(2)
  })
})
