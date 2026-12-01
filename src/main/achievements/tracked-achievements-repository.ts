import { z } from 'zod'
import { DEFAULT_TRACKED_ACHIEVEMENTS, trackedAchievementsSchema } from '@shared/achievements.ts'
import type { TrackedAchievements } from '@shared/achievements.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), trackedAchievementsSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type TrackedAchievementsUpdater = (current: TrackedAchievements) => TrackedAchievements

export interface TrackedAchievementsRepository {
  /** Returns an empty list for accounts that have never tracked anything. */
  findByAccountId: (accountId: string) => Promise<TrackedAchievements>
  update: (accountId: string, updater: TrackedAchievementsUpdater) => Promise<TrackedAchievements>
  delete: (accountId: string) => Promise<void>
}

export function createFileTrackedAchievementsRepository(filePath: string): TrackedAchievementsRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Tracked achievements store'
  })

  return {
    findByAccountId: (accountId) =>
      store.exclusive(async (file) => file.accounts[accountId] ?? DEFAULT_TRACKED_ACHIEVEMENTS),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = trackedAchievementsSchema.parse(updater(file.accounts[accountId] ?? DEFAULT_TRACKED_ACHIEVEMENTS))
        await save({ ...file, accounts: { ...file.accounts, [accountId]: next } })
        return next
      }),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
