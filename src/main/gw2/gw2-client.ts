import type { z } from 'zod'
import {
  accountAchievementsSchema,
  accountMasteriesSchema,
  accountRecipesSchema,
  accountSchema,
  bankSchema,
  charactersSchema,
  currenciesSchema,
  errorBodySchema,
  legendaryArmorySchema,
  itemDetailsSchema,
  materialCategoriesSchema,
  materialsSchema,
  pricesSchema,
  sharedInventorySchema,
  tokenInfoSchema,
  walletSchema
} from '@main/gw2/gw2-schemas.ts'
import type {
  AccountAchievement,
  AccountMastery,
  CurrencyDefinition,
  Gw2Account,
  Gw2Character,
  ItemDetails,
  ItemPrice,
  ItemSlots,
  ItemStack,
  MaterialCategory,
  MaterialStack,
  TokenInfo,
  WalletEntry
} from '@main/gw2/gw2-schemas.ts'

const GW2_API_BASE_URL = 'https://api.guildwars2.com/v2'
const REQUEST_TIMEOUT_MS = 10_000
const SCHEMA_VERSION = 'latest'
/** Maximum IDs per request on bulk endpoints such as /v2/items. */
const BULK_PAGE_SIZE = 200

export type { Gw2Account, TokenInfo } from '@main/gw2/gw2-schemas.ts'

export class Gw2ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status when the message came from the API; null when the message is our own. */
    readonly status: number | null
  ) {
    super(message)
    this.name = 'Gw2ApiError'
  }
}

export interface Gw2Client {
  getTokenInfo: (apiKey: string) => Promise<TokenInfo>
  getAccount: (apiKey: string) => Promise<Gw2Account>
  getMaterials: (apiKey: string) => Promise<MaterialStack[]>
  getBank: (apiKey: string) => Promise<ItemSlots>
  getSharedInventory: (apiKey: string) => Promise<ItemSlots>
  /** All characters with bags and crafting disciplines. */
  getCharacters: (apiKey: string) => Promise<Gw2Character[]>
  getWallet: (apiKey: string) => Promise<WalletEntry[]>
  getAccountAchievements: (apiKey: string) => Promise<AccountAchievement[]>
  getAccountMasteries: (apiKey: string) => Promise<AccountMastery[]>
  getAccountRecipes: (apiKey: string) => Promise<number[]>
  getLegendaryArmory: (apiKey: string) => Promise<ItemStack[]>
  /** Public Trading Post prices; sent without the API key. */
  getPrices: (itemIds: readonly number[]) => Promise<ItemPrice[]>
  /** Public material storage categories with their item IDs in in-game order. */
  getMaterialCategories: () => Promise<MaterialCategory[]>
  /** Public item names and icons, fetched in pages of 200; unknown IDs are simply absent. */
  getItems: (itemIds: readonly number[]) => Promise<ItemDetails[]>
  /** Public definitions of every wallet currency (name, description, icon, order). */
  getCurrencies: () => Promise<CurrencyDefinition[]>
}

async function readErrorText(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null)
  const parsed = errorBodySchema.safeParse(body)
  return parsed.success ? parsed.data.text : response.statusText
}

/** `apiKey` is null for public endpoints, so no key is ever sent where it isn't needed. */
async function get<T>(
  fetchImpl: typeof fetch,
  path: string,
  apiKey: string | null,
  schema: z.ZodType<T>
): Promise<T> {
  const headers: Record<string, string> = { 'X-Schema-Version': SCHEMA_VERSION }
  if (apiKey !== null) headers['Authorization'] = `Bearer ${apiKey}`

  let response: Response
  try {
    response = await fetchImpl(`${GW2_API_BASE_URL}${path}`, {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    })
  } catch {
    throw new Gw2ApiError('Could not reach the Guild Wars 2 API. Check your connection.', null)
  }

  if (!response.ok) {
    throw new Gw2ApiError(await readErrorText(response), response.status)
  }

  const body: unknown = await response.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new Gw2ApiError(`Unexpected response from the Guild Wars 2 API (${path}).`, null)
  }
  return parsed.data
}

function authorizedGet<T>(fetchImpl: typeof fetch, path: string, apiKey: string, schema: z.ZodType<T>): Promise<T> {
  return get(fetchImpl, path, apiKey, schema)
}

async function getItems(fetchImpl: typeof fetch, itemIds: readonly number[]): Promise<ItemDetails[]> {
  const pages: number[][] = []
  for (let start = 0; start < itemIds.length; start += BULK_PAGE_SIZE) {
    pages.push(itemIds.slice(start, start + BULK_PAGE_SIZE))
  }
  const results = await Promise.all(
    pages.map((page) => get(fetchImpl, `/items?ids=${page.join(',')}`, null, itemDetailsSchema))
  )
  return results.flat()
}

/** /v2/commerce/prices answers 206 and omits IDs that cannot be traded. */
async function getPrices(fetchImpl: typeof fetch, itemIds: readonly number[]): Promise<ItemPrice[]> {
  if (itemIds.length === 0) return []
  return get(fetchImpl, `/commerce/prices?ids=${itemIds.join(',')}`, null, pricesSchema)
}

export function createGw2Client(fetchImpl: typeof fetch = fetch): Gw2Client {
  return {
    getTokenInfo: (apiKey) => authorizedGet(fetchImpl, '/tokeninfo', apiKey, tokenInfoSchema),
    getAccount: (apiKey) => authorizedGet(fetchImpl, '/account', apiKey, accountSchema),
    getMaterials: (apiKey) => authorizedGet(fetchImpl, '/account/materials', apiKey, materialsSchema),
    getBank: (apiKey) => authorizedGet(fetchImpl, '/account/bank', apiKey, bankSchema),
    getSharedInventory: (apiKey) => authorizedGet(fetchImpl, '/account/inventory', apiKey, sharedInventorySchema),
    getCharacters: (apiKey) => authorizedGet(fetchImpl, '/characters?ids=all', apiKey, charactersSchema),
    getWallet: (apiKey) => authorizedGet(fetchImpl, '/account/wallet', apiKey, walletSchema),
    getAccountAchievements: (apiKey) =>
      authorizedGet(fetchImpl, '/account/achievements', apiKey, accountAchievementsSchema),
    getAccountMasteries: (apiKey) => authorizedGet(fetchImpl, '/account/masteries', apiKey, accountMasteriesSchema),
    getAccountRecipes: (apiKey) => authorizedGet(fetchImpl, '/account/recipes', apiKey, accountRecipesSchema),
    getLegendaryArmory: (apiKey) =>
      authorizedGet(fetchImpl, '/account/legendaryarmory', apiKey, legendaryArmorySchema),
    getMaterialCategories: () => get(fetchImpl, '/materials?ids=all', null, materialCategoriesSchema),
    getPrices: (itemIds) => getPrices(fetchImpl, itemIds),
    getItems: (itemIds) => getItems(fetchImpl, itemIds),
    getCurrencies: () => get(fetchImpl, '/currencies?ids=all', null, currenciesSchema)
  }
}
