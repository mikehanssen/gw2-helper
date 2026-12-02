import type { GithubReleaseChecker } from '@main/updates/github-release-checker.ts'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import { isReleaseUrl, selectLatestRelease } from '@main/updates/release-selection.ts'
import type { AvailableRelease } from '@main/updates/release-selection.ts'
import type { UpdateStrategy } from '@main/updates/update-strategy.ts'

interface GithubNotifyStrategyDeps {
  checker: GithubReleaseChecker
  currentVersion: string
  /** See `artifactName` in electron-builder.yml; null opens the release page instead of an installer. */
  assetSuffix: string | null
  openExternal: (url: string) => Promise<void>
}

/** The installer name suffix for this OS/arch, matching `artifactName` in electron-builder.yml. */
export function toAssetSuffix(platform: NodeJS.Platform, arch: string): string | null {
  if (platform === 'darwin' && (arch === 'arm64' || arch === 'x64')) return `-mac-${arch}.dmg`
  return null
}

/**
 * Used where in-app installs are impossible (macOS without code signing): finds the newest release
 * through the GitHub API and opens its installer in the browser.
 */
export function createGithubNotifyStrategy({
  checker,
  currentVersion,
  assetSuffix,
  openExternal
}: Readonly<GithubNotifyStrategyDeps>): UpdateStrategy {
  let latest: AvailableRelease | null = null

  return {
    canAutoInstall: false,

    check: async (includePrereleases) => {
      const releases = await checker.listReleases()
      latest = selectLatestRelease(releases, { currentVersion, includePrereleases, assetSuffix })
      return latest === null ? { status: 'up-to-date' } : { status: 'available', ...latest }
    },

    download: async () => {
      if (latest === null) throw new UpdateError('There is no update to download.')
      const url = latest.downloadUrl ?? latest.releaseUrl
      // Already filtered by the selection; checked again because this is the last step before leaving the app.
      if (!isReleaseUrl(url)) throw new UpdateError('The update link is not a GW Helper release.')
      await openExternal(url)
    },

    install: () => {
      throw new UpdateError('Open the downloaded installer to finish the update.')
    }
  }
}
