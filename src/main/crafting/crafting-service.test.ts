import { describe, expect, it, vi } from 'vitest'
import { buildDetailsResolver } from '@main/crafting/crafting-main-test-fixtures.ts'
import type { CalculatorStateRepository } from '@main/crafting/calculator-state-repository.ts'
import { createCraftingService } from '@main/crafting/crafting-service.ts'
import type { RecipeCatalogService } from '@main/crafting/recipe-catalog.ts'
import type { ItemPriceService } from '@main/prices/item-price-service.ts'
import { VALID_API_KEY, buildGw2Character, buildGw2Client } from '@main/test-fixtures.ts'
import { DEFAULT_CALCULATOR_STATE, withOption, withTarget } from '@shared/crafting/calculator-state.ts'
import {
  ITEM,
  PROVISIONER_TOKEN,
  RUNE_PRICES,
  RUNE_RECIPES_BY_OUTPUT
} from '@shared/crafting/crafting-test-fixtures.ts'
import type { CalculatorState } from '@shared/crafting/types.ts'
import type { InventoryIndex } from '@shared/inventory.ts'

const NOW = new Date('2026-12-20T12:00:00Z')

const INVENTORY: InventoryIndex = {
  fetchedAt: NOW.toISOString(),
  entries: [
    {
      itemId: ITEM.ecto,
      name: 'Glob of Ectoplasm',
      icon: null,
      rarity: 'Exotic',
      total: 40,
      locations: [
        { kind: 'materials', character: null, count: 30 },
        { kind: 'equipped', character: 'Test Character', count: 10 }
      ]
    }
  ]
}

function buildRepository(state: CalculatorState): CalculatorStateRepository {
  return { findByAccountId: async () => state, update: vi.fn(), delete: vi.fn() }
}

const catalog: RecipeCatalogService = {
  load: async () => ({ recipesByOutput: RUNE_RECIPES_BY_OUTPUT, outputItemIds: [...RUNE_RECIPES_BY_OUTPUT.keys()] })
}

function buildService(state: CalculatorState, overrides: { getAccountRecipes?: () => Promise<number[]> } = {}) {
  const getPrices = vi.fn<ItemPriceService['getPrices']>(async (ids) =>
    new Map(ids.flatMap((id) => (RUNE_PRICES.has(id) ? [[id, RUNE_PRICES.get(id) as { buy: number; sell: number }]] : [])))
  )
  const getInventoryIndex = vi.fn(async () => INVENTORY)
  const service = createCraftingService({
    catalog,
    stateRepository: buildRepository(state),
    gw2Client: buildGw2Client({
      getAccountRecipes: overrides.getAccountRecipes ?? (async () => [9]),
      getCharacters: async () => [buildGw2Character({ crafting: [{ discipline: 'Tailor', rating: 500, active: true }] })],
      getWallet: async () => [{ id: PROVISIONER_TOKEN, value: 12 }]
    }),
    getApiKey: async () => VALID_API_KEY,
    getInventoryIndex,
    getCurrencies: async () => [{ id: PROVISIONER_TOKEN, name: 'Provisioner Token', description: '', icon: 'token.png', order: 1 }],
    priceService: { getPrices },
    resolveItemDetails: buildDetailsResolver({ [ITEM.rune]: 'Legendary Rune', [ITEM.ecto]: 'Glob of Ectoplasm' }),
    now: () => NOW
  })
  return { service, getPrices, getInventoryIndex }
}

const RUNE_STATE = withTarget(DEFAULT_CALCULATOR_STATE, ITEM.rune)

describe('createCraftingService', () => {
  it('test_calculate_fetchesPricesForEveryReachableItem', async () => {
    const { service, getPrices } = buildService(RUNE_STATE)

    await service.calculate('account-1')

    expect([...(getPrices.mock.calls[0]?.[0] ?? [])].sort((a, b) => a - b)).toEqual(
      [ITEM.rune, ITEM.giftOfRunes, ITEM.giftOfCraftsmanship, ITEM.clover, ITEM.ecto, ITEM.coin, ITEM.crystal, ITEM.mote]
    )
  })

  it('test_calculate_resolvesNamesCurrenciesAndAccountStatus', async () => {
    const { service } = buildService(RUNE_STATE)

    const result = await service.calculate('account-1')

    expect(result.calculatedAt).toBe(NOW.toISOString())
    expect(result.items[ITEM.rune]?.name).toBe('Legendary Rune')
    expect(result.items[ITEM.mote]?.name).toBe(`Unknown item #${ITEM.mote}`)
    expect(result.currencies[PROVISIONER_TOKEN]?.name).toBe('Provisioner Token')
    expect(result.requiredRecipes[0]?.isUnlocked).toBe(true)
    expect(result.requiredDisciplines[0]?.isMet).toBe(true)
    expect(result.currencyRequirements.find((row) => row.currencyId === PROVISIONER_TOKEN)).toMatchObject({
      owned: 12,
      missing: 38
    })
  })

  it('test_calculate_useOwnMaterials_neverCountsEquippedItems', async () => {
    const { service } = buildService(withOption(RUNE_STATE, 'useOwnMaterials', true))

    const result = await service.calculate('account-1')

    expect(result.usedOwned).toEqual([{ itemId: ITEM.ecto, count: 30 }])
    expect(result.owned[ITEM.ecto]).toEqual({ total: 30, locations: [{ kind: 'materials', character: null, count: 30 }] })
  })

  it('test_calculate_accountEndpointFails_leavesStatusUnknown', async () => {
    const { service } = buildService(RUNE_STATE, {
      getAccountRecipes: async () => {
        throw new Error('missing scope')
      }
    })

    const result = await service.calculate('account-1')

    expect(result.requiredRecipes[0]?.isUnlocked).toBeNull()
    expect(result.totalCost).toBeGreaterThan(0)
  })

  it('test_calculate_force_refetchesOwnedItems', async () => {
    const { service, getInventoryIndex } = buildService(RUNE_STATE)

    await service.calculate('account-1', { force: true })

    expect(getInventoryIndex).toHaveBeenCalledWith('account-1', { force: true })
  })

  it('test_calculate_noTargets_returnsEmptyResult', async () => {
    const { service } = buildService(DEFAULT_CALCULATOR_STATE)

    const result = await service.calculate('account-1')

    expect(result.trees).toEqual([])
    expect(result.totalCost).toBe(0)
  })
})
