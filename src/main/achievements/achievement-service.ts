import type {
  Achievement,
  AchievementCatalog,
  AchievementCatalogResponse,
  AchievementProgress,
  ObjectiveNames
} from '@shared/achievements.ts'
import type { AchievementCatalogRepository } from '@main/achievements/achievement-catalog-repository.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { AchievementDefinition, NamedIcon } from '@main/gw2/gw2-schemas.ts'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { logger } from '@main/logger.ts'

/** Definitions only change with game updates. */
const DEFAULT_CATALOG_TTL_MS = 24 * 60 * 60 * 1000
/** The API itself caches account endpoints for about this long. */
const DEFAULT_PROGRESS_TTL_MS = 5 * 60 * 1000

export interface AchievementService {
  /** Groups, categories and definitions; served from disk for 24h, stale if a refresh fails. */
  getCatalog: (options?: Readonly<{ force?: boolean }>) => Promise<AchievementCatalogResponse>
  /** The account's achievement progress and daily/monthly AP. `force` bypasses the cache. */
  getProgress: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<AchievementProgress>
  /** Names and icons of an achievement's item, skin and mini objectives, keyed by bit index. */
  getObjectiveNames: (achievementId: number) => Promise<ObjectiveNames>
  clear: (accountId: string) => void
}

interface AchievementServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  catalogRepository: AchievementCatalogRepository
  itemDetails: ItemDetailsRepository
  catalogTtlMs?: number
  progressTtlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  expiresAt: number
}

function toAchievement(definition: Readonly<AchievementDefinition>): Achievement {
  return {
    id: definition.id,
    name: definition.name,
    icon: definition.icon ?? null,
    description: definition.description,
    requirement: definition.requirement,
    lockedText: definition.locked_text,
    flags: definition.flags,
    tiers: definition.tiers,
    // Item and skin bits come with `text: ''`; null lets the UI fall back to the resolved name.
    bits: definition.bits.map((bit) => ({ type: bit.type, id: bit.id ?? null, text: bit.text || null })),
    rewards: definition.rewards.map((reward) => ({
      type: reward.type,
      id: reward.id ?? null,
      count: reward.count ?? null,
      region: reward.region ?? null
    })),
    pointCap: definition.point_cap ?? null
  }
}

function bitIdsOfType(achievement: Readonly<Achievement>, type: string): number[] {
  return [...new Set(achievement.bits.flatMap((bit) => (bit.type === type && bit.id !== null ? [bit.id] : [])))]
}

function byId(entries: readonly NamedIcon[]): Map<number, { name: string; icon: string | null }> {
  return new Map(entries.map((entry) => [entry.id, { name: entry.name, icon: entry.icon ?? null }]))
}

export function createAchievementService({
  gw2Client,
  getApiKey,
  catalogRepository,
  itemDetails,
  catalogTtlMs = DEFAULT_CATALOG_TTL_MS,
  progressTtlMs = DEFAULT_PROGRESS_TTL_MS,
  now = () => new Date()
}: Readonly<AchievementServiceDeps>): AchievementService {
  const resolveItemDetails = createItemDetailsResolver(gw2Client, itemDetails)
  let catalog: AchievementCatalog | null = null
  /** Shared by concurrent callers so the ~40-page download never runs twice at once. */
  let catalogDownload: Promise<AchievementCatalog> | null = null
  const progressByAccount = new Map<string, Cached<AchievementProgress>>()
  const objectiveNames = new Map<number, ObjectiveNames>()

  const isFresh = (value: Readonly<AchievementCatalog>) =>
    new Date(value.fetchedAt).getTime() + catalogTtlMs > now().getTime()

  async function download(): Promise<AchievementCatalog> {
    const [groups, categories] = await Promise.all([gw2Client.getAchievementGroups(), gw2Client.getAchievementCategories()])
    const ids = [...new Set(categories.flatMap((category) => category.achievements))]
    const definitions = await gw2Client.getAchievements(ids)
    const next: AchievementCatalog = {
      fetchedAt: now().toISOString(),
      groups: groups.map((group) => ({ id: group.id, name: group.name, order: group.order, categoryIds: group.categories })),
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        order: category.order,
        icon: category.icon ?? null,
        achievementIds: category.achievements
      })),
      achievements: definitions.map(toAchievement)
    }
    await catalogRepository.save(next)
    objectiveNames.clear()
    return next
  }

  function downloadOnce(): Promise<AchievementCatalog> {
    catalogDownload ??= download().finally(() => {
      catalogDownload = null
    })
    return catalogDownload
  }

  async function loadCatalog(force: boolean): Promise<AchievementCatalogResponse> {
    catalog ??= await catalogRepository.find()
    if (!force && catalog && isFresh(catalog)) return { ...catalog, isStale: false }
    try {
      catalog = await downloadOnce()
      return { ...catalog, isStale: false }
    } catch (error) {
      if (!catalog) throw error
      logger.warn('Achievement catalog refresh failed; serving the cached copy', error)
      return { ...catalog, isStale: true }
    }
  }

  async function buildProgress(accountId: string): Promise<AchievementProgress> {
    const apiKey = await getApiKey(accountId)
    const [entries, account] = await Promise.all([gw2Client.getAccountAchievements(apiKey), gw2Client.getAccount(apiKey)])
    return {
      fetchedAt: now().toISOString(),
      dailyAp: account.daily_ap ?? null,
      monthlyAp: account.monthly_ap ?? null,
      entries: entries.map((entry) => ({
        id: entry.id,
        current: entry.current ?? null,
        max: entry.max ?? null,
        isDone: entry.done,
        bits: entry.bits ?? [],
        repeated: Math.max(0, entry.repeated ?? 0),
        isUnlocked: entry.unlocked ?? true
      }))
    }
  }

  async function buildObjectiveNames(achievementId: number): Promise<ObjectiveNames> {
    const { achievements } = await loadCatalog(false)
    const achievement = achievements.find((candidate) => candidate.id === achievementId)
    if (!achievement) return {}
    const [items, skins, minis] = await Promise.all([
      resolveItemDetails(bitIdsOfType(achievement, 'Item')),
      gw2Client.getSkins(bitIdsOfType(achievement, 'Skin')).then(byId),
      gw2Client.getMinis(bitIdsOfType(achievement, 'Minipet')).then(byId)
    ])
    const sources: Readonly<Record<string, ReadonlyMap<number, { name: string; icon: string | null }>>> = {
      Item: items,
      Skin: skins,
      Minipet: minis
    }
    const names: ObjectiveNames = {}
    achievement.bits.forEach((bit, index) => {
      const found = bit.id === null ? undefined : sources[bit.type]?.get(bit.id)
      if (found) names[String(index)] = { name: found.name, icon: found.icon }
    })
    return names
  }

  return {
    getCatalog: (options = {}) => loadCatalog(options.force ?? false),

    getProgress: async (accountId, options = {}) => {
      const cached = progressByAccount.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.value
      const value = await buildProgress(accountId)
      progressByAccount.set(accountId, { value, expiresAt: now().getTime() + progressTtlMs })
      return value
    },

    getObjectiveNames: async (achievementId) => {
      const cached = objectiveNames.get(achievementId)
      if (cached) return cached
      const value = await buildObjectiveNames(achievementId)
      objectiveNames.set(achievementId, value)
      return value
    },

    clear: (accountId) => {
      progressByAccount.delete(accountId)
    }
  }
}
