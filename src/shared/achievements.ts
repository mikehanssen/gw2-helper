import { z } from 'zod'

/** Combined in-game cap on AP from daily and monthly achievements. */
export const ACHIEVEMENT_DAILY_AP_CAP = 15_000
export const MAX_TRACKED_ACHIEVEMENTS = 50
export const ACHIEVEMENT_SEARCH_LIMIT = 100

/** Achievements with these flags award AP towards the daily/monthly cap, not permanent AP. */
const DAILY_FLAGS: readonly string[] = ['Daily', 'Monthly']

const achievementTierSchema = z.object({ count: z.number().int(), points: z.number().int() })

export const achievementSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  icon: z.string().nullable(),
  description: z.string(),
  requirement: z.string(),
  lockedText: z.string(),
  flags: z.array(z.string()),
  tiers: z.array(achievementTierSchema),
  /** Objectives; `id` points at an item, skin or mini depending on `type`. */
  bits: z.array(z.object({ type: z.string(), id: z.number().int().nullable(), text: z.string().nullable() })),
  rewards: z.array(
    z.object({
      type: z.string(),
      id: z.number().int().nullable(),
      count: z.number().int().nullable(),
      region: z.string().nullable()
    })
  ),
  /** Total AP a repeatable achievement can award; null when not repeatable. */
  pointCap: z.number().int().nullable()
})

export const achievementCategorySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: z.string(),
  order: z.number().int(),
  icon: z.string().nullable(),
  achievementIds: z.array(z.number().int())
})

export const achievementGroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number().int(),
  categoryIds: z.array(z.number().int())
})

export const achievementCatalogSchema = z.object({
  fetchedAt: z.string(),
  groups: z.array(achievementGroupSchema),
  categories: z.array(achievementCategorySchema),
  achievements: z.array(achievementSchema)
})

export const achievementProgressEntrySchema = z.object({
  id: z.number().int(),
  current: z.number().int().nullable(),
  max: z.number().int().nullable(),
  isDone: z.boolean(),
  /** Indexes into the definition's `bits` that are completed. */
  bits: z.array(z.number().int()),
  repeated: z.number().int().nonnegative(),
  isUnlocked: z.boolean()
})

export const achievementProgressSchema = z.object({
  fetchedAt: z.string(),
  /** Null when the key lacks the `progression` permission. */
  dailyAp: z.number().int().nullable(),
  monthlyAp: z.number().int().nullable(),
  entries: z.array(achievementProgressEntrySchema)
})

export const trackedAchievementsSchema = z.object({ trackedIds: z.array(z.number().int()).default([]) })

export const objectiveNameSchema = z.object({ name: z.string(), icon: z.string().nullable() })

export type Achievement = z.infer<typeof achievementSchema>
export type AchievementCategory = z.infer<typeof achievementCategorySchema>
export type AchievementGroup = z.infer<typeof achievementGroupSchema>
export type AchievementCatalog = z.infer<typeof achievementCatalogSchema>
/** `isStale` is true when a refresh failed and the cached catalog is served instead. */
export type AchievementCatalogResponse = AchievementCatalog & { isStale: boolean }
export type AchievementProgressEntry = z.infer<typeof achievementProgressEntrySchema>
export type AchievementProgress = z.infer<typeof achievementProgressSchema>
export type TrackedAchievements = z.infer<typeof trackedAchievementsSchema>
/** Objective names keyed by bit index; Text bits and unknown IDs are absent. */
export type ObjectiveNames = Record<string, z.infer<typeof objectiveNameSchema>>

export const DEFAULT_TRACKED_ACHIEVEMENTS: TrackedAchievements = { trackedIds: [] }

export interface CatalogIndex {
  achievementsById: ReadonlyMap<number, Achievement>
  categoriesById: ReadonlyMap<number, AchievementCategory>
  /** First category listing each achievement, for navigating from a tracked achievement. */
  categoryIdByAchievementId: ReadonlyMap<number, number>
  /** Groups and their categories in in-game order, without empty categories. */
  groups: readonly AchievementGroup[]
}

export interface TierProgress {
  current: number
  /** Count needed for the final tier. */
  max: number
  tiersReached: number
  tiersTotal: number
  nextTier: z.infer<typeof achievementTierSchema> | null
}

export interface PointsSummary {
  earned: number
  total: number
}

export interface CategorySummary {
  completed: number
  total: number
  points: PointsSummary
  tiersReached: number
  tiersTotal: number
  objectivesDone: number
  objectivesTotal: number
}

export interface AccountSummary {
  completed: number
  total: number
  permanent: PointsSummary
  /** Daily and monthly AP against the shared cap; null without the `progression` permission. */
  dailyMonthly: PointsSummary | null
}

export function indexCatalog(catalog: Readonly<AchievementCatalog>): CatalogIndex {
  const achievementsById = new Map(catalog.achievements.map((achievement) => [achievement.id, achievement]))
  const categoriesById = new Map(
    catalog.categories.map((category) => [
      category.id,
      // Categories may list achievements that the API no longer returns.
      { ...category, achievementIds: category.achievementIds.filter((id) => achievementsById.has(id)) }
    ])
  )
  const categoryIdByAchievementId = new Map<number, number>()
  const byOrder = (a: Readonly<{ order: number }>, b: Readonly<{ order: number }>) => a.order - b.order
  const groups = [...catalog.groups].sort(byOrder).map((group) => ({
    ...group,
    categoryIds: group.categoryIds
      .flatMap((id) => categoriesById.get(id) ?? [])
      .filter((category) => category.achievementIds.length > 0)
      .sort(byOrder)
      .map((category) => category.id)
  }))
  for (const group of groups) {
    for (const categoryId of group.categoryIds) {
      for (const achievementId of categoriesById.get(categoryId)?.achievementIds ?? []) {
        if (!categoryIdByAchievementId.has(achievementId)) categoryIdByAchievementId.set(achievementId, categoryId)
      }
    }
  }
  return { achievementsById, categoriesById, categoryIdByAchievementId, groups }
}

export function indexProgress(progress: Readonly<AchievementProgress> | null): ReadonlyMap<number, AchievementProgressEntry> {
  return new Map((progress?.entries ?? []).map((entry) => [entry.id, entry]))
}

export function isDailyAchievement(achievement: Readonly<Achievement>): boolean {
  return achievement.flags.some((flag) => DAILY_FLAGS.includes(flag))
}

export function isRepeatable(achievement: Readonly<Achievement>): boolean {
  return achievement.flags.includes('Repeatable')
}

function tierPointsSum(achievement: Readonly<Achievement>): number {
  return achievement.tiers.reduce((sum, tier) => sum + tier.points, 0)
}

export function tierProgress(
  achievement: Readonly<Achievement>,
  entry: Readonly<AchievementProgressEntry> | undefined
): TierProgress {
  const max = entry?.max ?? achievement.tiers.at(-1)?.count ?? 0
  // A finished non-repeatable achievement may omit `current`.
  const current = entry?.isDone && !isRepeatable(achievement) ? Math.max(entry.current ?? max, max) : (entry?.current ?? 0)
  const tiersReached = achievement.tiers.filter((tier) => current >= tier.count).length
  return {
    current,
    max,
    tiersReached,
    tiersTotal: achievement.tiers.length,
    nextTier: achievement.tiers.find((tier) => current < tier.count) ?? null
  }
}

/** The API leaves a double space where the game shows the tier count ("Kill  centaurs."). */
const REQUIREMENT_COUNT_GAP = /(\S) {2}(\S)/

export function formatRequirement(achievement: Readonly<Achievement>, tiers: Readonly<TierProgress>): string {
  const count = tiers.nextTier?.count ?? tiers.max
  if (count <= 0) return achievement.requirement
  return achievement.requirement.replace(REQUIREMENT_COUNT_GAP, `$1 ${count.toLocaleString('en-US')} $2`)
}

export function totalPoints(achievement: Readonly<Achievement>): number {
  const tierPoints = tierPointsSum(achievement)
  if (isRepeatable(achievement) && achievement.pointCap !== null && achievement.pointCap > 0) {
    return Math.max(achievement.pointCap, tierPoints)
  }
  return tierPoints
}

export function earnedPoints(
  achievement: Readonly<Achievement>,
  entry: Readonly<AchievementProgressEntry> | undefined
): number {
  if (!entry) return 0
  const { tiersReached } = tierProgress(achievement, entry)
  const current = achievement.tiers.slice(0, tiersReached).reduce((sum, tier) => sum + tier.points, 0)
  const earned = current + entry.repeated * tierPointsSum(achievement)
  return Math.min(earned, totalPoints(achievement))
}

export function isAchievementDone(entry: Readonly<AchievementProgressEntry> | undefined): boolean {
  return entry?.isDone ?? false
}

export function summarizeAchievements(
  achievements: readonly Achievement[],
  progressById: ReadonlyMap<number, AchievementProgressEntry>
): CategorySummary {
  const summary: CategorySummary = {
    completed: 0,
    total: achievements.length,
    points: { earned: 0, total: 0 },
    tiersReached: 0,
    tiersTotal: 0,
    objectivesDone: 0,
    objectivesTotal: 0
  }
  return achievements.reduce((acc, achievement) => {
    const entry = progressById.get(achievement.id)
    const tiers = tierProgress(achievement, entry)
    const bitsDone = entry?.isDone ? achievement.bits.length : (entry?.bits.length ?? 0)
    return {
      ...acc,
      completed: acc.completed + (isAchievementDone(entry) ? 1 : 0),
      points: {
        earned: acc.points.earned + earnedPoints(achievement, entry),
        total: acc.points.total + totalPoints(achievement)
      },
      tiersReached: acc.tiersReached + tiers.tiersReached,
      tiersTotal: acc.tiersTotal + tiers.tiersTotal,
      objectivesDone: acc.objectivesDone + Math.min(bitsDone, achievement.bits.length),
      objectivesTotal: acc.objectivesTotal + achievement.bits.length
    }
  }, summary)
}

export function categoryAchievements(index: Readonly<CatalogIndex>, categoryId: number): Achievement[] {
  return (index.categoriesById.get(categoryId)?.achievementIds ?? []).flatMap(
    (id) => index.achievementsById.get(id) ?? []
  )
}

/** Account-wide totals; only achievements listed in a category count, like the in-game panel. */
export function summarizeAccount(
  index: Readonly<CatalogIndex>,
  progress: Readonly<AchievementProgress> | null
): AccountSummary {
  const progressById = indexProgress(progress)
  const listed = [...index.categoryIdByAchievementId.keys()].flatMap((id) => index.achievementsById.get(id) ?? [])
  const all = summarizeAchievements(listed, progressById)
  const permanent = summarizeAchievements(
    listed.filter((achievement) => !isDailyAchievement(achievement)),
    progressById
  )
  const hasDailyAp = progress !== null && (progress.dailyAp !== null || progress.monthlyAp !== null)
  return {
    completed: all.completed,
    total: all.total,
    permanent: permanent.points,
    dailyMonthly: hasDailyAp
      ? {
          earned: Math.min((progress.dailyAp ?? 0) + (progress.monthlyAp ?? 0), ACHIEVEMENT_DAILY_AP_CAP),
          total: ACHIEVEMENT_DAILY_AP_CAP
        }
      : null
  }
}

/** Case-insensitive match on name, description and requirement, limited to categorised achievements. */
export function searchAchievements(index: Readonly<CatalogIndex>, query: string): Achievement[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  const results: Achievement[] = []
  for (const id of index.categoryIdByAchievementId.keys()) {
    const achievement = index.achievementsById.get(id)
    if (!achievement) continue
    const haystack = `${achievement.name}\n${achievement.description}\n${achievement.requirement}`.toLowerCase()
    if (haystack.includes(needle)) results.push(achievement)
    if (results.length >= ACHIEVEMENT_SEARCH_LIMIT) break
  }
  return results
}

export function withTracking(
  tracked: Readonly<TrackedAchievements>,
  achievementId: number,
  isTracked: boolean
): TrackedAchievements {
  const isAlreadyTracked = tracked.trackedIds.includes(achievementId)
  if (isTracked === isAlreadyTracked) return { ...tracked }
  return {
    ...tracked,
    trackedIds: isTracked ? [...tracked.trackedIds, achievementId] : tracked.trackedIds.filter((id) => id !== achievementId)
  }
}

export const ALMOST_DONE_LIMIT = 100

export interface AlmostDoneFilters {
  givesAp: boolean
  hasItemReward: boolean
  /** Null shows every group. */
  groupId: string | null
  hideRepeatable: boolean
}

export const DEFAULT_ALMOST_DONE_FILTERS: AlmostDoneFilters = {
  givesAp: false,
  hasItemReward: false,
  groupId: null,
  hideRepeatable: false
}

export interface AlmostDoneRow {
  achievement: Achievement
  categoryId: number
  /** Progress towards the final tier, 0–1. */
  fraction: number
  current: number
  max: number
  /** AP awarded by the next tier; 0 when the next tier gives none. */
  nextTierPoints: number
}

function matchesAlmostDoneFilters(
  achievement: Readonly<Achievement>,
  groupId: string | undefined,
  filters: Readonly<AlmostDoneFilters>
): boolean {
  if (filters.givesAp && totalPoints(achievement) <= 0) return false
  if (filters.hasItemReward && !achievement.rewards.some((reward) => reward.type === 'Item')) return false
  if (filters.groupId !== null && groupId !== filters.groupId) return false
  if (filters.hideRepeatable && (isRepeatable(achievement) || isDailyAchievement(achievement))) return false
  return true
}

/** Started but unfinished categorised achievements, closest to completion first. */
export function almostDoneAchievements(
  index: Readonly<CatalogIndex>,
  progressById: ReadonlyMap<number, AchievementProgressEntry>,
  filters: Readonly<AlmostDoneFilters>
): AlmostDoneRow[] {
  const groupIdByCategoryId = new Map(
    index.groups.flatMap((group) => group.categoryIds.map((categoryId) => [categoryId, group.id] as const))
  )
  const rows: AlmostDoneRow[] = []
  for (const [achievementId, categoryId] of index.categoryIdByAchievementId) {
    const achievement = index.achievementsById.get(achievementId)
    const entry = progressById.get(achievementId)
    // Achievements without a known target can't be ranked, so they are left out.
    if (!achievement || !entry || entry.isDone || entry.max === null || entry.max <= 0) continue
    if (!matchesAlmostDoneFilters(achievement, groupIdByCategoryId.get(categoryId), filters)) continue
    const tiers = tierProgress(achievement, entry)
    if (tiers.current <= 0 || tiers.current >= tiers.max) continue
    rows.push({
      achievement,
      categoryId,
      fraction: tiers.current / tiers.max,
      current: tiers.current,
      max: tiers.max,
      nextTierPoints: tiers.nextTier?.points ?? 0
    })
  }
  return rows
    .sort((a, b) => b.fraction - a.fraction || a.max - a.current - (b.max - b.current))
    .slice(0, ALMOST_DONE_LIMIT)
}
