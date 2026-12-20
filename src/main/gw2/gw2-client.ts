import type { z } from 'zod'
import { logger } from '@main/logger.ts'
import {
  accountAchievementsSchema,
  accountMapChestsSchema,
  accountRaidsSchema,
  accountWorldBossesSchema,
  achievementCategoriesSchema,
  achievementCategorySchema,
  achievementDefinitionsSchema,
  achievementGroupsSchema,
  accountMasteriesSchema,
  accountMasteryPointsSchema,
  accountMinisSchema,
  accountRecipesSchema,
  accountSchema,
  backstoryAnswersSchema,
  backstoryQuestionsSchema,
  bankSchema,
  characterQuestsSchema,
  charactersSchema,
  currenciesSchema,
  deliverySchema,
  errorBodySchema,
  guildSchema,
  itemAttributeDetailsSchema,
  itemStatDefinitionsSchema,
  legendaryArmoryDefinitionsSchema,
  legendaryArmorySchema,
  itemSummariesSchema,
  itemDetailsSchema,
  materialCategoriesSchema,
  materialsSchema,
  miniDefinitionsSchema,
  namedIconsSchema,
  pricesSchema,
  professionsSchema,
  questsSchema,
  raidsSchema,
  recipeIdsSchema,
  recipesSchema,
  sharedInventorySchema,
  skillsSchema,
  specializationsSchema,
  storiesSchema,
  storySeasonsSchema,
  traitsSchema,
  tokenInfoSchema,
  transactionsSchema,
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
  AccountMasteryPoints,
  BackstoryAnswer,
  BackstoryQuestion,
  CurrencyDefinition,
  Delivery,
  Gw2Account,
  Gw2Character,
  Guild,
  ItemDetails,
  ItemPrice,
  ItemAttributeDetails,
  ItemSlots,
  ItemStack,
  ItemStatDefinition,
  ItemSummary,
  LegendaryArmoryDefinition,
  MaterialCategory,
  MaterialStack,
  MiniDefinition,
  NamedIcon,
  Profession,
  Quest,
  Raid,
  Recipe,
  Skill,
  Specialization,
  Story,
  StorySeason,
  TokenInfo,
  Trait,
  Transaction,
  WalletEntry,
  WizardsVaultProgress
} from '@main/gw2/gw2-schemas.ts'
import { DEFAULT_REQUEST_TIMEOUT_MS } from '@main/http/defaults.ts'
import { chunk } from '@shared/collections.ts'

const GW2_API_BASE_URL = 'https://api.guildwars2.com/v2'
const REQUEST_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_MS
const SCHEMA_VERSION = 'latest'
/** Largest page the Trading Post transaction endpoints serve. */
export const TRANSACTION_PAGE_SIZE = 200

export type TransactionSide = 'buys' | 'sells'
export type TransactionState = 'current' | 'history'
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

/** The request never got an answer: offline, DNS failure or timeout. */
export class Gw2NetworkError extends Gw2ApiError {
  constructor() {
    super('Could not reach the Guild Wars 2 API. Check your connection.', null)
    this.name = 'Gw2NetworkError'
  }
}

const SERVER_ERROR_STATUS = 500

/** True when the API could not answer at all (no network, or an outage), as opposed to rejecting the request. */
export function isGw2Unreachable(error: unknown): boolean {
  if (error instanceof Gw2NetworkError) return true
  return error instanceof Gw2ApiError && error.status !== null && error.status >= SERVER_ERROR_STATUS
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
  /** Every public miniature with icon, collection order and unlocking item. */
  getMiniDefinitions: () => Promise<MiniDefinition[]>
  /** IDs of the miniatures unlocked on the account; needs the `unlocks` scope. */
  getAccountMinis: (apiKey: string) => Promise<number[]>
  getAccountMasteries: (apiKey: string) => Promise<AccountMastery[]>
  /** Mastery points earned and spent per region, and the IDs of the unlocked points; needs `progression`. */
  getAccountMasteryPoints: (apiKey: string) => Promise<AccountMasteryPoints>
  getAccountRecipes: (apiKey: string) => Promise<number[]>
  getLegendaryArmory: (apiKey: string) => Promise<ItemStack[]>
  /** Public list of every Legendary Armory item with its maximum count. */
  getLegendaryArmoryDefinitions: () => Promise<LegendaryArmoryDefinition[]>
  /** Public Trading Post prices in pages of 200; sent without the API key. Untradable items are absent. */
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
  /** IDs of the world bosses looted since daily reset; needs the `progression` scope. */
  getAccountWorldBosses: (apiKey: string) => Promise<string[]>
  /** IDs of the Hero's Choice meta chests looted since daily reset; needs the `progression` scope. */
  getAccountMapChests: (apiKey: string) => Promise<string[]>
  /** Story Journal quest IDs the character completed; needs the `progression` scope. */
  getCharacterQuests: (apiKey: string, characterName: string) => Promise<number[]>
  /** Every public Story Journal season, story and quest. */
  getStorySeasons: () => Promise<StorySeason[]>
  getStories: () => Promise<Story[]>
  getQuests: () => Promise<Quest[]>
  /** Public backstory definitions; answer IDs look like `7-54`. */
  getBackstoryAnswers: (ids: readonly string[]) => Promise<BackstoryAnswer[]>
  getBackstoryQuestions: (ids: readonly number[]) => Promise<BackstoryQuestion[]>
  getSpecializations: (ids: readonly number[]) => Promise<Specialization[]>
  getTraits: (ids: readonly number[]) => Promise<Trait[]>
  getSkills: (ids: readonly number[]) => Promise<Skill[]>
  /** Every profession with its icons, chat link code and skill palette. */
  getProfessions: () => Promise<Profession[]>
  /** Public item details with prefix attributes and armor defense, fetched in pages of 200. */
  getItemAttributeDetails: (itemIds: readonly number[]) => Promise<ItemAttributeDetails[]>
  /** Names of item stat combinations such as Berserker's. */
  getItemStats: (ids: readonly number[]) => Promise<ItemStatDefinition[]>
  /** Public guild name and tag. */
  getGuild: (guildId: string) => Promise<Guild>
  /** Coins and items waiting in the Trading Post delivery box; needs the `tradingpost` scope. */
  getDelivery: (apiKey: string) => Promise<Delivery>
  /** One page of open (`current`) or filled (`history`) orders, newest first; needs the `tradingpost` scope. */
  getTransactions: (apiKey: string, state: TransactionState, side: TransactionSide, page: number) => Promise<Transaction[]>
  /** Public IDs of the recipes that craft the item. */
  searchRecipesByOutput: (itemId: number) => Promise<number[]>
  /** Public recipe definitions, fetched in pages of 200. */
  getRecipes: (ids: readonly number[]) => Promise<Recipe[]>
  /** Every public recipe ID (about 13,000). */
  getAllRecipeIds: () => Promise<number[]>
}

/** Most issues share a cause, so a few are enough to diagnose a schema change. */
const MAX_LOGGED_ISSUES = 5

function pathWithoutQuery(path: string): string {
  return path.split('?')[0] ?? path
}

/** Issue paths and zod's type messages only: response values (names, item data) never reach the log. */
function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, MAX_LOGGED_ISSUES)
    .map((issue) => `${issue.path.join('.') || '(root)'} ${issue.code}${'expected' in issue ? ` (expected ${String(issue.expected)})` : ''}`)
    .join('; ')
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
    throw new Gw2NetworkError()
  }

  if (!response.ok) {
    throw new Gw2ApiError(await readErrorText(response), response.status)
  }

  const body: unknown = await response.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    logger.warn(`GW2 API response for ${pathWithoutQuery(path)} did not match the schema: ${describeIssues(parsed.error)}`)
    throw new Gw2ApiError(`Unexpected response from the Guild Wars 2 API (${path}).`, null)
  }
  return parsed.data
}

function authorizedGet<T>(fetchImpl: typeof fetch, path: string, apiKey: string, schema: z.ZodType<T>): Promise<T> {
  return get(fetchImpl, path, apiKey, schema)
}

/** Bulk-ID endpoints answer 404 "all ids provided are invalid" where an empty list is meant. */
async function emptyOn404<T>(request: Promise<T[]>): Promise<T[]> {
  try {
    return await request
  } catch (error) {
    if (error instanceof Gw2ApiError && error.status === 404) return []
    throw error
  }
}

/** Bulk endpoints answer 404 "all ids provided are invalid" instead of an empty list (206 when only some are). */
async function getPage<T>(fetchImpl: typeof fetch, path: string, page: readonly number[], schema: z.ZodType<T[]>): Promise<T[]> {
  return emptyOn404(get(fetchImpl, `${path}?ids=${page.join(',')}`, null, schema))
}

/** Fetches a public bulk endpoint in pages of `BULK_PAGE_SIZE` IDs; no request when `ids` is empty. */
async function getPaged<T>(
  fetchImpl: typeof fetch,
  path: string,
  ids: readonly number[],
  schema: z.ZodType<T[]>
): Promise<T[]> {
  const pages = chunk(ids, BULK_PAGE_SIZE)
  // A rolling pool instead of fixed batches: one slow page no longer stalls the next five.
  const results: T[][] = new Array<T[]>(pages.length)
  let next = 0
  async function worker(): Promise<void> {
    while (next < pages.length) {
      const index = next++
      results[index] = await getPage(fetchImpl, path, pages[index] ?? [], schema)
    }
  }
  await Promise.all(Array.from({ length: Math.min(BULK_CONCURRENCY, pages.length) }, worker))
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
  return emptyOn404(
    authorizedGet(fetchImpl, `/account/achievements?ids=${ids.join(',')}`, apiKey, accountAchievementsSchema)
  )
}

/** Answer IDs are strings (`7-54`), so they can't go through the numeric `getPaged`; a character has at most ~6. */
async function getBackstoryAnswers(fetchImpl: typeof fetch, ids: readonly string[]): Promise<BackstoryAnswer[]> {
  if (ids.length === 0) return []
  return emptyOn404(
    get(fetchImpl, `/backstory/answers?ids=${ids.map(encodeURIComponent).join(',')}`, null, backstoryAnswersSchema)
  )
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
    getMiniDefinitions: () => get(fetchImpl, '/minis?ids=all', null, miniDefinitionsSchema),
    getAccountMinis: (apiKey) => authorizedGet(fetchImpl, '/account/minis', apiKey, accountMinisSchema),
    getAccountMasteries: (apiKey) => authorizedGet(fetchImpl, '/account/masteries', apiKey, accountMasteriesSchema),
    getAccountMasteryPoints: (apiKey) =>
      authorizedGet(fetchImpl, '/account/mastery/points', apiKey, accountMasteryPointsSchema),
    getAccountRecipes: (apiKey) => authorizedGet(fetchImpl, '/account/recipes', apiKey, accountRecipesSchema),
    getLegendaryArmory: (apiKey) =>
      authorizedGet(fetchImpl, '/account/legendaryarmory', apiKey, legendaryArmorySchema),
    getLegendaryArmoryDefinitions: () =>
      get(fetchImpl, '/legendaryarmory?ids=all', null, legendaryArmoryDefinitionsSchema),
    getMaterialCategories: () => get(fetchImpl, '/materials?ids=all', null, materialCategoriesSchema),
    // Answers 206 and omits IDs that cannot be traded (404 when none can).
    getPrices: (itemIds) => getPaged(fetchImpl, '/commerce/prices', itemIds, pricesSchema),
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
    getAccountRaids: (apiKey) => authorizedGet(fetchImpl, '/account/raids', apiKey, accountRaidsSchema),
    getAccountWorldBosses: (apiKey) => authorizedGet(fetchImpl, '/account/worldbosses', apiKey, accountWorldBossesSchema),
    getAccountMapChests: (apiKey) => authorizedGet(fetchImpl, '/account/mapchests', apiKey, accountMapChestsSchema),
    getCharacterQuests: (apiKey, characterName) =>
      authorizedGet(fetchImpl, `/characters/${encodeURIComponent(characterName)}/quests`, apiKey, characterQuestsSchema),
    getStorySeasons: () => get(fetchImpl, '/stories/seasons?ids=all', null, storySeasonsSchema),
    getStories: () => get(fetchImpl, '/stories?ids=all', null, storiesSchema),
    getQuests: () => get(fetchImpl, '/quests?ids=all', null, questsSchema),
    getBackstoryAnswers: (ids) => getBackstoryAnswers(fetchImpl, ids),
    getBackstoryQuestions: (ids) => getPaged(fetchImpl, '/backstory/questions', ids, backstoryQuestionsSchema),
    getSpecializations: (ids) => getPaged(fetchImpl, '/specializations', ids, specializationsSchema),
    getTraits: (ids) => getPaged(fetchImpl, '/traits', ids, traitsSchema),
    getSkills: (ids) => getPaged(fetchImpl, '/skills', ids, skillsSchema),
    getProfessions: () => get(fetchImpl, '/professions?ids=all', null, professionsSchema),
    getItemAttributeDetails: (itemIds) => getPaged(fetchImpl, '/items', itemIds, itemAttributeDetailsSchema),
    getItemStats: (ids) => getPaged(fetchImpl, '/itemstats', ids, itemStatDefinitionsSchema),
    getGuild: (guildId) => get(fetchImpl, `/guild/${encodeURIComponent(guildId)}`, null, guildSchema),
    getDelivery: (apiKey) => authorizedGet(fetchImpl, '/commerce/delivery', apiKey, deliverySchema),
    getTransactions: (apiKey, state, side, page) =>
      authorizedGet(
        fetchImpl,
        `/commerce/transactions/${state}/${side}?page=${page}&page_size=${TRANSACTION_PAGE_SIZE}`,
        apiKey,
        transactionsSchema
      ),
    searchRecipesByOutput: (itemId) => get(fetchImpl, `/recipes/search?output=${itemId}`, null, recipeIdsSchema),
    getRecipes: (ids) => getPaged(fetchImpl, '/recipes', ids, recipesSchema),
    getAllRecipeIds: () => get(fetchImpl, '/recipes', null, recipeIdsSchema)
  }
}
