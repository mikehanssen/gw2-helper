import type { CalculatorStateRepository } from '@main/crafting/calculator-state-repository.ts'
import type { RecipeCatalogService } from '@main/crafting/recipe-catalog.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { CurrencyDefinition } from '@main/gw2/gw2-schemas.ts'
import { toItemRef } from '@main/inventory/item-details-resolver.ts'
import type { ItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'
import { highestCraftingRatings } from '@main/legendary/progress-service.ts'
import { logger } from '@main/logger.ts'
import type { ItemPriceService } from '@main/prices/item-price-service.ts'
import { calculateCrafting } from '@shared/crafting/calculate.ts'
import { collectIds } from '@shared/crafting/derived.ts'
import { reachableItemIds } from '@shared/crafting/recipe-tree.ts'
import type { CraftingResult, CurrencyRef, OwnedBreakdown } from '@shared/crafting/types.ts'
import type { InventoryIndex } from '@shared/inventory.ts'

export interface CraftingService {
  /** Calculates the account's saved calculator; `force` refetches owned items. */
  calculate: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<CraftingResult>
}

interface CraftingServiceDeps {
  catalog: RecipeCatalogService
  stateRepository: CalculatorStateRepository
  gw2Client: Pick<Gw2Client, 'getAccountRecipes' | 'getCharacters' | 'getWallet'>
  getApiKey: (accountId: string) => Promise<string>
  getInventoryIndex: InventoryService['getIndex']
  getCurrencies: () => Promise<CurrencyDefinition[]>
  priceService: ItemPriceService
  resolveItemDetails: ItemDetailsResolver
  now?: () => Date
}

/** Account data only adds detail (owned counts, unlocks, ratings); a failed endpoint leaves that detail unknown. */
async function optional<T>(name: string, request: () => Promise<T>): Promise<T | null> {
  try {
    return await request()
  } catch (error) {
    logger.warn(`Crafting calculator: ${name} unavailable`, error)
    return null
  }
}

/** Equipped gear is never offered as a crafting material. */
function ownedCounts(index: Readonly<InventoryIndex> | null): Map<number, OwnedBreakdown> {
  const owned = new Map<number, OwnedBreakdown>()
  for (const entry of index?.entries ?? []) {
    const locations = entry.locations.filter((location) => location.kind !== 'equipped')
    const total = locations.reduce((sum, location) => sum + location.count, 0)
    if (total > 0) owned.set(entry.itemId, { total, locations })
  }
  return owned
}

function toCurrencyRefs(definitions: readonly CurrencyDefinition[] | null, ids: readonly number[]): Record<number, CurrencyRef> {
  const byId = new Map((definitions ?? []).map((currency) => [currency.id, currency]))
  return Object.fromEntries(
    ids.map((id) => {
      const currency = byId.get(id)
      return [id, { id, name: currency?.name ?? `Currency #${id}`, icon: currency?.icon ?? '' }]
    })
  )
}

export function createCraftingService({
  catalog,
  stateRepository,
  gw2Client,
  getApiKey,
  getInventoryIndex,
  getCurrencies,
  priceService,
  resolveItemDetails,
  now = () => new Date()
}: Readonly<CraftingServiceDeps>): CraftingService {
  async function accountData(accountId: string, force: boolean) {
    const apiKey = await getApiKey(accountId)
    const [inventory, recipes, characters, wallet] = await Promise.all([
      optional('owned items', () => getInventoryIndex(accountId, { force })),
      optional('unlocked recipes', () => gw2Client.getAccountRecipes(apiKey)),
      optional('crafting disciplines', () => gw2Client.getCharacters(apiKey)),
      optional('wallet', () => gw2Client.getWallet(apiKey))
    ])
    return {
      owned: ownedCounts(inventory),
      unlockedRecipeIds: recipes ? new Set(recipes) : null,
      disciplineRatings: characters ? highestCraftingRatings(characters) : null,
      wallet: wallet ? new Map(wallet.map((entry) => [entry.id, entry.value])) : null
    }
  }

  return {
    calculate: async (accountId, options = {}) => {
      const state = await stateRepository.findByAccountId(accountId)
      const { recipesByOutput } = await catalog.load()
      const targetIds = state.targets.map((target) => target.itemId)
      const [account, prices] = await Promise.all([
        accountData(accountId, options.force ?? false),
        priceService.getPrices(reachableItemIds(targetIds, recipesByOutput))
      ])

      const calculation = calculateCrafting({
        state,
        recipesByOutput,
        prices,
        owned: new Map([...account.owned].map(([id, breakdown]) => [id, breakdown.total])),
        unlockedRecipeIds: account.unlockedRecipeIds,
        disciplineRatings: account.disciplineRatings,
        wallet: account.wallet
      })

      const { itemIds, currencyIds } = collectIds(calculation.trees)
      const allItemIds = [...new Set([...itemIds, ...targetIds])]
      const [details, currencies] = await Promise.all([
        resolveItemDetails(allItemIds),
        currencyIds.length > 0 ? optional('currencies', getCurrencies) : Promise.resolve(null)
      ])
      const usedIds = new Set([...calculation.usedOwned.map((row) => row.itemId), ...targetIds])
      return {
        ...calculation,
        calculatedAt: now().toISOString(),
        items: Object.fromEntries(allItemIds.map((id) => [id, toItemRef(id, details.get(id))])),
        currencies: toCurrencyRefs(currencies, currencyIds),
        owned: Object.fromEntries([...account.owned].filter(([id]) => usedIds.has(id)))
      }
    }
  }
}
