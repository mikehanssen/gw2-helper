import { describe, expect, it, vi } from 'vitest'
import { createItemValueLoader } from '@main/prices/item-value-loader.ts'

describe('createItemValueLoader', () => {
  it('test_loader_combinesPricesWithDetails', async () => {
    const resolveItemDetails = vi.fn(async () =>
      new Map([[1, { name: 'Ectoplasm', icon: null, rarity: 'Exotic', type: 'CraftingMaterial', flags: [], vendorValue: 8 }]])
    )
    const getPrices = vi.fn(async () => new Map([[1, { buy: 2000, sell: 2100 }]]))
    const load = createItemValueLoader({ resolveItemDetails, priceService: { getPrices } })

    await expect(load([1, 2])).resolves.toEqual({
      '1': { buy: 2000, sell: 2100, vendorValue: 8, flags: [] },
      '2': { buy: null, sell: null, vendorValue: null, flags: [] }
    })
    expect(resolveItemDetails).toHaveBeenCalledWith([1, 2], { requireClassification: true })
  })

  it('test_loader_noItems_skipsLookups', async () => {
    const resolveItemDetails = vi.fn()
    const getPrices = vi.fn()

    await expect(createItemValueLoader({ resolveItemDetails, priceService: { getPrices } })([])).resolves.toEqual({})
    expect(getPrices).not.toHaveBeenCalled()
  })
})
