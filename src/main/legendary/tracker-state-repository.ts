import { z } from 'zod'
import { DEFAULT_TRACKER_STATE, trackerStateSchema } from '@shared/legendary/tracker-types.ts'
import type { TrackerState } from '@shared/legendary/tracker-types.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), trackerStateSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type TrackerStateUpdater = (current: TrackerState) => TrackerState

export interface TrackerStateRepository {
  /** Returns the defaults for accounts that have never been saved. */
  findByAccountId: (accountId: string) => Promise<TrackerState>
  update: (accountId: string, updater: TrackerStateUpdater) => Promise<TrackerState>
  delete: (accountId: string) => Promise<void>
}

export function createFileTrackerStateRepository(filePath: string): TrackerStateRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Legendary tracker store'
  })

  return {
    findByAccountId: (accountId) =>
      store.exclusive(async (file) => file.accounts[accountId] ?? DEFAULT_TRACKER_STATE),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = trackerStateSchema.parse(updater(file.accounts[accountId] ?? DEFAULT_TRACKER_STATE))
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
