import { autoUpdater } from 'electron-updater'
import { createElectronUpdaterStrategy } from '@main/updates/electron-updater-strategy.ts'
import { createGithubReleaseChecker } from '@main/updates/github-release-checker.ts'
import { createGithubNotifyStrategy, toAssetSuffix } from '@main/updates/github-notify-strategy.ts'
import type { StatusReporter, UpdateStrategy } from '@main/updates/update-strategy.ts'

interface PlatformStrategyOptions {
  isPackaged: boolean
  platform: NodeJS.Platform
  arch: string
  currentVersion: string
  userAgent: string
  openExternal: (url: string) => Promise<void>
}

/**
 * Windows installs updates in the app. macOS cannot until builds are code-signed (Squirrel.Mac rejects
 * unsigned updates), so it only notifies. Development builds have nothing to update.
 */
export function selectStrategyFactory({
  isPackaged,
  platform,
  arch,
  currentVersion,
  userAgent,
  openExternal
}: Readonly<PlatformStrategyOptions>): ((report: StatusReporter) => UpdateStrategy) | null {
  if (!isPackaged) return null
  if (platform === 'win32') return (report) => createElectronUpdaterStrategy(autoUpdater, report)
  return () =>
    createGithubNotifyStrategy({
      checker: createGithubReleaseChecker({ userAgent }),
      currentVersion,
      assetSuffix: toAssetSuffix(platform, arch),
      openExternal
    })
}
