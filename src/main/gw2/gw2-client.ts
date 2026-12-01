import type { z } from 'zod'
import {
  accountAchievementsSchema,
  accountRaidsSchema,
  achievementCategoriesSchema,
  achievementCategorySchema,
  achievementDefinitionsSchema,
  achievementGroupsSchema,
  accountMasteriesSchema,
  accountRecipesSchema,
  accountSchema,
  bankSchema,
  charactersSchema,
  currenciesSchema,
  errorBodySchema,
  legendaryArmoryDefinitionsSchema,
  legendaryArmorySchema,
  itemSummariesSchema,
  itemDetailsSchema,
  materialCategoriesSchema,
  materialsSchema,
  namedIconsSchema,
  pricesSchema,
  raidsSchema,
  sharedInventorySchema,
  tokenInfoSchema,
  walletSchema,
  wizardsVaultProgressSchema
} from '@main/gw2/gw2-schemas.ts'
import type {
  AccountAchievement,
  AchievementCategory,
  AchievementCategoryDetails,
  AchievementDefinition,
  AchievementGroup,
  AccountMastery,
  CurrencyDefinition,
  Gw2Account,
  Gw2Character,
  ItemDetails,
  ItemPrice,
  ItemSlots,
  ItemStack,
  ItemSummary,
  LegendaryArmoryDefinition,
  MaterialCategory,
  MaterialStack,
  NamedIcon,
  Raid,
  TokenInfo,
  WalletEntry,
  WizardsVaultProgress
} from '@main/gw2/gw2-schemas.ts'

const GW2_API_BASE_URL = 'https://api.guildwars2.com/v2'
const REQUEST_TIMEOUT_MS = 10_000
const SCHEMA_VERSION = 'latest'
/** Maximum IDs per request on bulk endpoints such as /v2/items. */
const BULK_PAGE_SIZE = 200
/** Pages fetched at once; the full achievement list is ~40 pages and the API rate-limits bursts. */
const BULK_CONCURRENCY = 6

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
  /** Progress for just these achievements; empty when the account has none of them started. */
  getAccountAchievementsByIds: (apiKey: string, ids: readonly number[]) => Promise<AccountAchievement[]>
  /** Public achievement category with the achievement IDs it currently holds. */
  getAchievementCategory: (categoryId: number) => Promise<AchievementCategory>
  /** Public achievement definitions, fetched in pages of 200; unknown IDs are simply absent. */
  getAchievements: (ids: readonly number[]) => Promise<AchievementDefinition[]>
  /** Every public achievement category with its achievement IDs. */
  getAchievementCategories: () => Promise<AchievementCategoryDetails[]>
  /** Every public achievement group (top level of the in-game achievement panel). */
  getAchievementGroups: () => Promise<AchievementGroup[]>
  /** Public skin names and icons, fetched in pages of 200. */
  getSkins: (ids: readonly number[]) => Promise<NamedIcon[]>
  /** Public miniature names and icons, fetched in pages of 200. */
  getMinis: (ids: readonly number[]) => Promise<NamedIcon[]>
  getAccountMasteries: (apiKey: string) => Promise<AccountMastery[]>
  getAccountRecipes: (apiKey: string) => Promise<number[]>
  getLegendaryArmory: (apiKey: string) => Promise<ItemStack[]>
  /** Public list of every Legendary Armory item with its maximum count. */
  getLegendaryArmoryDefinitions: () => Promise<LegendaryArmoryDefinition[]>
  /** Public Trading Post prices; sent without the API key. */
  getPrices: (itemIds: readonly number[]) => Promise<ItemPrice[]>
  /** Public material storage categories with their item IDs in in-game order. */
  getMaterialCategories: () => Promise<MaterialCategory[]>
  /** Public item names and icons, fetched in pages of 200; unknown IDs are simply absent. */
  getItems: (itemIds: readonly number[]) => Promise<ItemDetails[]>
  /** Public item names, icons, types and type details, fetched in pages of 200; unknown IDs are simply absent. */
  getItemSummaries: (itemIds: readonly number[]) => Promise<ItemSummary[]>
  /** Public definitions of every wallet currency (name, description, icon, order). */
  getCurrencies: () => Promise<CurrencyDefinition[]>
  getWizardsVaultDaily: (apiKey: string) => Promise<WizardsVaultProgress>
  getWizardsVaultWeekly: (apiKey: string) => Promise<WizardsVaultProgress>
  getWizardsVaultSpecial: (apiKey: string) => Promise<WizardsVaultProgress>
  /** Public raid definitions: wings and their bosses/checkpoints in release order. */
  getRaids: () => Promise<Raid[]>
  /** IDs of the raid events the account cleared since weekly reset. */
  getAccountRaids: (apiKey: string) => Promise<string[]>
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

/** Bulk endpoints answer 404 "all ids provided are invalid" instead of an empty list (206 when only some are). */
async function getPage<T>(fetchImpl: typeof fetch, path: string, page: readonly number[], schema: z.ZodType<T[]>): Promise<T[]> {
  try {
    return await get(fetchImpl, `${path}?ids=${page.join(',')}`, null, schema)
  } catch (error) {
    if (error instanceof Gw2ApiError && error.status === 404) return []
    throw error
  }
}

/** Fetches a public bulk endpoint in pages of `BULK_PAGE_SIZE` IDs; no request when `ids` is empty. */
async function getPaged<T>(
  fetchImpl: typeof fetch,
  path: string,
  ids: readonly number[],
  schema: z.ZodType<T[]>
): Promise<T[]> {
  const pages: number[][] = []
  for (let start = 0; start < ids.length; start += BULK_PAGE_SIZE) {
    pages.push(ids.slice(start, start + BULK_PAGE_SIZE))
  }
  const results: T[][] = []
  for (let start = 0; start < pages.length; start += BULK_CONCURRENCY) {
    const batch = pages.slice(start, start + BULK_CONCURRENCY)
    results.push(...(await Promise.all(batch.map((page) => getPage(fetchImpl, path, page, schema)))))
  }
  return results.flat()
}

function getItems(fetchImpl: typeof fetch, itemIds: readonly number[]): Promise<ItemDetails[]> {
  return getPaged(fetchImpl, '/items', itemIds, itemDetailsSchema)
}

/** The API answers 404 "all ids provided are invalid" when none of the IDs has progress yet. */
async function getAccountAchievementsByIds(
  fetchImpl: typeof fetch,
  apiKey: string,
  ids: readonly number[]
): Promise<AccountAchievement[]> {
  if (ids.length === 0) return []
  try {
    return await authorizedGet(fetchImpl, `/account/achievements?ids=${ids.join(',')}`, apiKey, accountAchievementsSchema)
  } catch (error) {
    if (error instanceof Gw2ApiError && error.status === 404) return []
    throw error
  }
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
    getAccountAchievementsByIds: (apiKey, ids) => getAccountAchievementsByIds(fetchImpl, apiKey, ids),
    getAchievementCategory: (categoryId) =>
      get(fetchImpl, `/achievements/categories/${categoryId}`, null, achievementCategorySchema),
    getAchievements: (ids) => getPaged(fetchImpl, '/achievements', ids, achievementDefinitionsSchema),
    getAchievementCategories: () =>
      get(fetchImpl, '/achievements/categories?ids=all', null, achievementCategoriesSchema),
    getAchievementGroups: () => get(fetchImpl, '/achievements/groups?ids=all', null, achievementGroupsSchema),
    getSkins: (ids) => getPaged(fetchImpl, '/skins', ids, namedIconsSchema),
    getMinis: (ids) => getPaged(fetchImpl, '/minis', ids, namedIconsSchema),
    getAccountMasteries: (apiKey) => authorizedGet(fetchImpl, '/account/masteries', apiKey, accountMasteriesSchema),
    getAccountRecipes: (apiKey) => authorizedGet(fetchImpl, '/account/recipes', apiKey, accountRecipesSchema),
    getLegendaryArmory: (apiKey) =>
      authorizedGet(fetchImpl, '/account/legendaryarmory', apiKey, legendaryArmorySchema),
    getLegendaryArmoryDefinitions: () =>
      get(fetchImpl, '/legendaryarmory?ids=all', null, legendaryArmoryDefinitionsSchema),
    getMaterialCategories: () => get(fetchImpl, '/materials?ids=all', null, materialCategoriesSchema),
    getPrices: (itemIds) => getPrices(fetchImpl, itemIds),
    getItems: (itemIds) => getItems(fetchImpl, itemIds),
    getItemSummaries: (itemIds) => getPaged(fetchImpl, '/items', itemIds, itemSummariesSchema),
    getCurrencies: () => get(fetchImpl, '/currencies?ids=all', null, currenciesSchema),
    getWizardsVaultDaily: (apiKey) =>
      authorizedGet(fetchImpl, '/account/wizardsvault/daily', apiKey, wizardsVaultProgressSchema),
    getWizardsVaultWeekly: (apiKey) =>
      authorizedGet(fetchImpl, '/account/wizardsvault/weekly', apiKey, wizardsVaultProgressSchema),
    getWizardsVaultSpecial: (apiKey) =>
      authorizedGet(fetchImpl, '/account/wizardsvault/special', apiKey, wizardsVaultProgressSchema),
    getRaids: () => get(fetchImpl, '/raids?ids=all', null, raidsSchema),
    getAccountRaids: (apiKey) => authorizedGet(fetchImpl, '/account/raids', apiKey, accountRaidsSchema)
  }
}
