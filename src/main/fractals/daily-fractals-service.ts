import { DAILY_FRACTALS_CATEGORY_ID, groupDailyFractals } from '@shared/fractals.ts'
import type { DailyAchievement, DailyFractals } from '@shared/fractals.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'

/** The API itself caches account endpoints for about this long. */
const DEFAULT_PROGRESS_TTL_MS = 5 * 60 * 1000

export interface DailyFractalsService {
  /** Today's daily fractals with the account's completion. `force` bypasses the progress cache. */
  getDaily: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<DailyFractals>
  clear: (accountId: string) => void
}

interface DailyFractalsServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  progressTtlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  expiresAt: number
}

export function createDailyFractalsService({
  gw2Client,
  getApiKey,
  progressTtlMs = DEFAULT_PROGRESS_TTL_MS,
  now = () => new Date()
}: Readonly<DailyFractalsServiceDeps>): DailyFractalsService {
  // The day's list is the same for every account and only changes at daily reset.
  let todays: Cached<DailyAchievement[]> | null = null
  const dailies = new Map<string, Cached<DailyFractals>>()

  async function getTodaysAchievements(): Promise<DailyAchievement[]> {
    if (todays && todays.expiresAt > now().getTime()) return todays.value
    const category = await gw2Client.getAchievementCategory(DAILY_FRACTALS_CATEGORY_ID)
    const definitions = await gw2Client.getAchievements(category.achievements)
    todays = { value: definitions, expiresAt: nextDailyReset(now()).getTime() }
    return definitions
  }

  async function build(accountId: string): Promise<DailyFractals> {
    const [achievements, apiKey] = await Promise.all([getTodaysAchievements(), getApiKey(accountId)])
    const progress = await gw2Client.getAccountAchievementsByIds(
      apiKey,
      achievements.map((achievement) => achievement.id)
    )
    const doneIds = new Set(progress.filter((entry) => entry.done).map((entry) => entry.id))
    return { fetchedAt: now().toISOString(), ...groupDailyFractals(achievements, doneIds) }
  }

  return {
    getDaily: async (accountId, options = {}) => {
      const cached = dailies.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.value
      const value = await build(accountId)
      // Never serve yesterday's fractals after reset, even inside the TTL.
      const expiresAt = Math.min(now().getTime() + progressTtlMs, nextDailyReset(now()).getTime())
      dailies.set(accountId, { value, expiresAt })
      return value
    },
    clear: (accountId) => {
      dailies.delete(accountId)
    }
  }
}
