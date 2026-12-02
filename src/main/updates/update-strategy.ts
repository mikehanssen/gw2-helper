import type { UpdateStatus } from '@shared/updates.ts'

/** Pushes status changes that happen outside a check, such as download progress. */
export type StatusReporter = (status: UpdateStatus) => void

/** How one platform finds, fetches and applies updates. The update service owns state, timing and settings. */
export interface UpdateStrategy {
  canAutoInstall: boolean
  /** Resolves with the status the check ended in. */
  check: (includePrereleases: boolean) => Promise<UpdateStatus>
  /** Starts the download (or opens it in the browser) for the release the last check found. */
  download: () => Promise<void>
  /** Restarts into a downloaded update. */
  install: () => void
}
