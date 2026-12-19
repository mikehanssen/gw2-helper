import { DEFAULT_TRACKED_ACHIEVEMENTS, trackedAchievementsSchema } from '@shared/achievements.ts'
import type { TrackedAchievements } from '@shared/achievements.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'

export type TrackedAchievementsUpdater = (current: TrackedAchievements) => TrackedAchievements

export interface TrackedAchievementsRepository {
  /** Returns an empty list for accounts that have never tracked anything. */
  findByAccountId: (accountId: string) => Promise<TrackedAchievements>
  update: (accountId: string, updater: TrackedAchievementsUpdater) => Promise<TrackedAchievements>
  delete: (accountId: string) => Promise<void>
}

export function createFileTrackedAchievementsRepository(filePath: string): TrackedAchievementsRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: trackedAchievementsSchema,
    defaultValue: DEFAULT_TRACKED_ACHIEVEMENTS,
    label: 'Tracked achievements store'
  })
}
