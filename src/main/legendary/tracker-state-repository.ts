import { DEFAULT_TRACKER_STATE, trackerStateSchema } from '@shared/legendary/tracker-types.ts'
import type { TrackerState } from '@shared/legendary/tracker-types.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'

export type TrackerStateUpdater = (current: TrackerState) => TrackerState

export interface TrackerStateRepository {
  /** Returns the defaults for accounts that have never been saved. */
  findByAccountId: (accountId: string) => Promise<TrackerState>
  update: (accountId: string, updater: TrackerStateUpdater) => Promise<TrackerState>
  delete: (accountId: string) => Promise<void>
}

export function createFileTrackerStateRepository(filePath: string): TrackerStateRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: trackerStateSchema,
    defaultValue: DEFAULT_TRACKER_STATE,
    label: 'Legendary tracker store'
  })
}
