import { z } from 'zod'

/** The public repository whose GitHub releases the app updates from. `electron-builder.yml` repeats it under `publish`. */
export const GITHUB_REPO = { owner: 'mikehanssen', repo: 'gw2-helper' } as const

/** Release pages and installer downloads all live under this prefix; nothing else is ever opened for an update. */
export const RELEASES_URL_PREFIX = `https://github.com/${GITHUB_REPO.owner}/${GITHUB_REPO.repo}/releases/`

export const appSettingsSchema = z.object({
  /** Offer pre-releases such as `v1.2.0-beta.1`. */
  includePrereleases: z.boolean()
})

export type AppSettings = z.infer<typeof appSettingsSchema>

export const DEFAULT_APP_SETTINGS: AppSettings = { includePrereleases: false }

export type UpdateStatus =
  /** Development builds never check. */
  | { status: 'disabled' }
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'up-to-date' }
  /** `downloadUrl` is the installer for this OS/arch, or null when only the release page fits. */
  | { status: 'available'; version: string; releaseUrl: string; downloadUrl: string | null }
  | { status: 'downloading'; version: string; percent: number }
  /** Downloaded and installed on restart (or quit). */
  | { status: 'ready'; version: string }
  | { status: 'error'; message: string }

export type UpdateState = UpdateStatus & {
  currentVersion: string
  /** ISO timestamp of the last finished check, or null before the first one. */
  lastCheckedAt: string | null
  includePrereleases: boolean
  /** True where updates download and install in the app; false where "Download" opens the browser. */
  canAutoInstall: boolean
}
