import { describe, expect, it, vi } from 'vitest'
import type { InventoryIndex } from '@shared/inventory.ts'
import { createInventoryCleanupService } from '@main/inventory/inventory-cleanup-service.ts'
import type { CachedItemDetails } from '@main/inventory/item-details-repository.ts'

const INDEX: InventoryIndex = {
  fetchedAt: '2026-12-19T10:00:00.000Z',
  entries: [
    { itemId: 1, name: 'Test Junk', icon: null, rarity: 'Junk', total: 2, locations: [{ kind: 'bank', character: null, count: 2 }] },
    { itemId: 2, name: 'Test Bag', icon: null, rarity: 'Fine', total: 1, locations: [{ kind: 'shared', character: null, count: 1 }] }
  ]
}

const DETAILS = new Map<number, CachedItemDetails>([
  [1, { name: 'Test Junk', icon: null, rarity: 'Junk', type: 'Trophy', flags: [], vendorValue: 30, detailsType: null }],
  [2, { name: 'Test Bag', icon: null, rarity: 'Fine', type: 'Container', flags: ['AccountBound'], vendorValue: 0 }]
])

describe('createInventoryCleanupService', () => {
  function buildService() {
    const getIndex = vi.fn(async () => INDEX)
    const resolveItemDetails = vi.fn(async () => DETAILS)
    const getPrices = vi.fn(async () => new Map())
    const service = createInventoryCleanupService({
      inventoryService: { getIndex },
      resolveItemDetails,
      priceService: { getPrices }
    })
    return { service, getIndex, resolveItemDetails, getPrices }
  }

  it('test_getPlan_buildsGroupsFromIndexDetailsAndPrices', async () => {
    const { service, resolveItemDetails, getPrices } = buildService()

    const plan = await service.getPlan('account-1')

    expect(resolveItemDetails).toHaveBeenCalledWith([1, 2], { requireClassification: true })
    expect(getPrices).toHaveBeenCalledWith([1])
    expect(plan.fetchedAt).toBe(INDEX.fetchedAt)
    expect(plan.groups.map((group) => group.suggestions.map((suggestion) => suggestion.itemId))).toEqual([[1], [], [2]])
    expect(plan.groups[0]?.totalValue).toBe(60)
  })

  it('test_getPlan_force_passesThroughToIndex', async () => {
    const { service, getIndex } = buildService()

    await service.getPlan('account-1', { force: true })

    expect(getIndex).toHaveBeenCalledWith('account-1', { force: true })
  })

  it('test_getPlan_indexFails_rejects', async () => {
    const { service, getIndex } = buildService()
    getIndex.mockRejectedValueOnce(new Error('API down'))

    await expect(service.getPlan('account-1')).rejects.toThrow('API down')
  })
})
