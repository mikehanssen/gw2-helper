import { describe, expect, it, vi } from 'vitest'
import { createWalletService } from '@main/wallet/wallet-service.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')

function definition(id: number, name: string, order: number) {
  return { id, name, description: `${name} description`, icon: `https://render.guildwars2.com/${id}.png`, order }
}

function buildService(now: () => Date = () => START) {
  const getCurrencies = vi.fn(async () => [definition(1, 'Coin', 101), definition(70, 'Legendary Insight', 360), definition(74, '', 114)])
  const getWallet = vi.fn(async () => [{ id: 1, value: 1_234_567 }])
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  const service = createWalletService({ gw2Client: buildGw2Client({ getCurrencies, getWallet }), getApiKey, now })
  return { service, getCurrencies, getWallet }
}

describe('createWalletService', () => {
  it('test_getOverview_mergesBalancesAndSkipsUnnamed', async () => {
    const { service } = buildService()

    const overview = await service.getOverview('a')

    expect(overview.fetchedAt).toBe(START.toISOString())
    expect(overview.currencies.map((currency) => [currency.name, currency.amount])).toEqual([
      ['Coin', 1_234_567],
      ['Legendary Insight', 0]
    ])
  })

  it('test_getOverview_withinTtl_isCached', async () => {
    const { service, getWallet } = buildService()

    await service.getOverview('a')
    await service.getOverview('a')

    expect(getWallet).toHaveBeenCalledTimes(1)
  })

  it('test_getOverview_force_refetchesWalletButNotDefinitions', async () => {
    const { service, getWallet, getCurrencies } = buildService()

    await service.getOverview('a')
    await service.getOverview('a', { force: true })

    expect(getWallet).toHaveBeenCalledTimes(2)
    expect(getCurrencies).toHaveBeenCalledTimes(1)
  })

  it('test_getOverview_afterTtl_refetches', async () => {
    let now = START
    const { service, getWallet } = buildService(() => now)

    await service.getOverview('a')
    now = new Date(START.getTime() + 6 * 60 * 1000)
    await service.getOverview('a')

    expect(getWallet).toHaveBeenCalledTimes(2)
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getWallet } = buildService()

    await service.getOverview('a')
    service.clear('a')
    await service.getOverview('a')

    expect(getWallet).toHaveBeenCalledTimes(2)
  })
})
