import { describe, expect, it, vi } from 'vitest'
import { PROVISIONER_ITEM_IDS } from '@shared/provisioner-tokens.ts'
import { createProvisionerTokensService } from '@main/provisioner/provisioner-tokens-service.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-12-09T12:00:00.000Z')
/** Large Skull: the Black Citadel tab takes 20 for a token. */
const LARGE_SKULL_ID = 24366

function buildService(now: () => Date = () => START) {
  const getPrices = vi.fn(async () => [{ id: LARGE_SKULL_ID, buys: { unit_price: 40 }, sells: { unit_price: 50 } }])
  const getItems = vi.fn(async () => [{ id: LARGE_SKULL_ID, name: 'Large Skull', icon: 'skull.png', rarity: 'Fine' }])
  const service = createProvisionerTokensService({ gw2Client: buildGw2Client({ getPrices, getItems }), now })
  return { service, getPrices, getItems }
}

describe('createProvisionerTokensService', () => {
  it('test_getTokens_pricesTabsByInstantBuy', async () => {
    const { service, getPrices } = buildService()

    const result = await service.getTokens()

    expect(getPrices).toHaveBeenCalledWith(PROVISIONER_ITEM_IDS)
    expect(result.fetchedAt).toBe(START.toISOString())
    expect(result.merchants).toEqual([
      expect.objectContaining({
        merchant: 'Ash Legion Provisioner',
        tokens: [expect.objectContaining({ tab: 'Black Citadel', itemName: 'Large Skull', quantity: 20, cost: 1000 })]
      })
    ])
  })

  it('test_getTokens_withinTtl_isCached', async () => {
    const { service, getPrices } = buildService()

    await service.getTokens()
    await service.getTokens()

    expect(getPrices).toHaveBeenCalledTimes(1)
  })

  it('test_getTokens_force_refetchesPricesButNotItems', async () => {
    const { service, getPrices, getItems } = buildService()

    await service.getTokens()
    await service.getTokens({ force: true })

    expect(getPrices).toHaveBeenCalledTimes(2)
    expect(getItems).toHaveBeenCalledTimes(1)
  })
})
