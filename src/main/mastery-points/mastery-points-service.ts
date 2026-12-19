import { indexCatalog } from '@shared/achievements.ts'
import type { AchievementCatalog, AchievementProgressEntry } from '@shared/achievements.ts'
import { compareMasteryRegions, masteryRegionName } from '@shared/mastery-points.ts'
import type { MasteryPoint, MasteryPointSource, MasteryPointsOverview, MasteryRegion } from '@shared/mastery-points.ts'
import type { AchievementService } from '@main/achievements/achievement-service.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { AccountMasteryPoints } from '@main/gw2/gw2-schemas.ts'
import { ACCOUNT_DATA_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_TTL_MS = ACCOUNT_DATA_TTL_MS
const MASTERY_REWARD_TYPE = 'Mastery'

export interface MasteryPointsService {
  /** Every mastery point by region with the account's unlock state; cached for 5 minutes unless `force`. */
  getOverview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<MasteryPointsOverview>
  clear: (accountId: string) => void
}

interface MasteryPointsServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  achievementService: Pick<AchievementService, 'getCatalog' | 'getProgress'>
  ttlMs?: number
  now?: () => Date
}

interface RewardedPoint {
  region: string
  masteryId: number
  source: MasteryPointSource
}

function rewardedPoints(
  catalog: Readonly<AchievementCatalog>,
  progressById: ReadonlyMap<number, AchievementProgressEntry>
): RewardedPoint[] {
  const index = indexCatalog(catalog)
  return catalog.achievements.flatMap((achievement) =>
    achievement.rewards.flatMap((reward) => {
      if (reward.type !== MASTERY_REWARD_TYPE || reward.id === null || reward.region === null) return []
      const categoryId = index.categoryIdByAchievementId.get(achievement.id) ?? null
      const source: MasteryPointSource = {
        achievementId: achievement.id,
        name: achievement.name,
        categoryId,
        categoryName: (categoryId !== null ? index.categoriesById.get(categoryId)?.name : undefined) ?? 'Other',
        requirement: achievement.requirement,
        isDone: progressById.get(achievement.id)?.isDone ?? false
      }
      return [{ region: reward.region, masteryId: reward.id, source }]
    })
  )
}

function bySourceName(a: Readonly<MasteryPointSource>, b: Readonly<MasteryPointSource>): number {
  return a.categoryName.localeCompare(b.categoryName) || a.name.localeCompare(b.name)
}

/** Category then name, matching the wiki's Mastery point unlocks tables. */
function byFirstSource(a: Readonly<MasteryPoint>, b: Readonly<MasteryPoint>): number {
  const [first, second] = [a.sources[0], b.sources[0]]
  if (!first || !second) return 0
  return bySourceName(first, second) || a.masteryId - b.masteryId
}

export function buildMasteryRegions(
  catalog: Readonly<AchievementCatalog>,
  progressEntries: readonly AchievementProgressEntry[],
  account: Readonly<AccountMasteryPoints>
): MasteryRegion[] {
  const progressById = new Map(progressEntries.map((entry) => [entry.id, entry]))
  const unlocked = new Set(account.unlocked)
  const pointsByRegion = new Map<string, Map<number, MasteryPointSource[]>>()
  for (const { region, masteryId, source } of rewardedPoints(catalog, progressById)) {
    const points = pointsByRegion.get(region) ?? new Map<number, MasteryPointSource[]>()
    points.set(masteryId, [...(points.get(masteryId) ?? []), source])
    pointsByRegion.set(region, points)
  }
  const totalsByRegion = new Map(account.totals.map((total) => [total.region, total]))

  return [...pointsByRegion]
    .sort(([a], [b]) => compareMasteryRegions(a, b))
    .map(([region, sourcesById]) => {
      const points = [...sourcesById].map(([masteryId, sources]) => ({
        masteryId,
        // Some points (e.g. Nightmare Fractal) are not always granted, so a finished achievement counts too.
        isUnlocked: unlocked.has(masteryId) || sources.some((source) => source.isDone),
        sources: [...sources].sort(bySourceName)
      }))
      const totals = totalsByRegion.get(region)
      return {
        id: region,
        name: masteryRegionName(region),
        earned: totals?.earned ?? points.filter((point) => point.isUnlocked).length,
        spent: totals?.spent ?? 0,
        points: points.sort(byFirstSource)
      }
    })
}

export function createMasteryPointsService({
  gw2Client,
  getApiKey,
  achievementService,
  ttlMs = DEFAULT_TTL_MS,
  now = () => new Date()
}: Readonly<MasteryPointsServiceDeps>): MasteryPointsService {
  const overviewByAccount = createTtlCache<string, MasteryPointsOverview>({ ttlMs, now })

  async function buildOverview(accountId: string, force: boolean): Promise<MasteryPointsOverview> {
    const apiKey = await getApiKey(accountId)
    const [catalog, progress, account] = await Promise.all([
      achievementService.getCatalog(),
      achievementService.getProgress(accountId, { force }),
      gw2Client.getAccountMasteryPoints(apiKey)
    ])
    return {
      fetchedAt: now().toISOString(),
      isCatalogStale: catalog.isStale,
      regions: buildMasteryRegions(catalog, progress.entries, account)
    }
  }

  return {
    getOverview: (accountId, options = {}) =>
      overviewByAccount.getOrLoad(accountId, () => buildOverview(accountId, options.force ?? false), options),
    clear: (accountId) => {
      overviewByAccount.delete(accountId)
    }
  }
}
