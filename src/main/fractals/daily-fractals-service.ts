import { DAILY_FRACTALS_CATEGORY_ID, groupDailyFractals } from '@shared/fractals.ts'
import type { DailyAchievement, DailyFractals } from '@shared/fractals.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'
import { createTtlCache, createTtlValue } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { ACCOUNT_DATA_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_PROGRESS_TTL_MS = ACCOUNT_DATA_TTL_MS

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

export function createDailyFractalsService({
  gw2Client,
  getApiKey,
  progressTtlMs = DEFAULT_PROGRESS_TTL_MS,
  now = () => new Date()
}: Readonly<DailyFractalsServiceDeps>): DailyFractalsService {
  // The day's list is the same for every account and only changes at daily reset.
  const todays = createTtlValue<DailyAchievement[]>({ ttlMs: Infinity, now, notAfter: nextDailyReset })
  // Never serve yesterday's fractals after reset, even inside the TTL.
  const dailies = createTtlCache<string, DailyFractals>({ ttlMs: progressTtlMs, now, notAfter: nextDailyReset })

  function getTodaysAchievements(): Promise<DailyAchievement[]> {
    return todays.getOrLoad(async () => {
      const category = await gw2Client.getAchievementCategory(DAILY_FRACTALS_CATEGORY_ID)
      return gw2Client.getAchievements(category.achievements)
    })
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
    getDaily: (accountId, options) => dailies.getOrLoad(accountId, () => build(accountId), options),
    clear: (accountId) => {
      dailies.delete(accountId)
    }
  }
}
