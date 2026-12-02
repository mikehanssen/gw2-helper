import type { AppUpdater } from 'electron-updater'
import { logger } from '@main/logger.ts'
import type { StatusReporter, UpdateStrategy } from '@main/updates/update-strategy.ts'

export const DOWNLOAD_FAILED_MESSAGE = 'The update could not be downloaded. Please try again later.'

/**
 * Windows: electron-updater reads `latest.yml` (or `beta.yml`) from the GitHub release, downloads the
 * installer in the background and installs it on restart or quit. Builds are unsigned, so integrity rests
 * on HTTPS plus the sha512 in the release's update file.
 */
export function createElectronUpdaterStrategy(updater: AppUpdater, report: StatusReporter): UpdateStrategy {
  let pendingVersion: string | null = null

  updater.autoDownload = true
  updater.autoInstallOnAppQuit = true
  updater.logger = {
    info: (message?: unknown) => logger.info(`[updater] ${String(message)}`),
    warn: (message?: unknown) => logger.warn(`[updater] ${String(message)}`),
    error: (message?: unknown) => logger.error(`[updater] ${String(message)}`)
  }

  updater.on('update-available', (info) => {
    pendingVersion = info.version
    report({ status: 'downloading', version: info.version, percent: 0 })
  })
  updater.on('download-progress', (progress) => {
    if (pendingVersion === null) return
    report({ status: 'downloading', version: pendingVersion, percent: Math.round(progress.percent) })
  })
  updater.on('update-downloaded', (info) => report({ status: 'ready', version: info.version }))
  // Check failures also reject `checkForUpdates`, which the update service reports; this covers the download.
  updater.on('error', () => {
    if (pendingVersion !== null) report({ status: 'error', message: DOWNLOAD_FAILED_MESSAGE })
    pendingVersion = null
  })

  return {
    canAutoInstall: true,

    check: async (includePrereleases) => {
      updater.allowPrerelease = includePrereleases
      // Leaving the beta channel must never install an older stable version.
      updater.allowDowngrade = false
      const result = await updater.checkForUpdates()
      if (result === null || !result.isUpdateAvailable) return { status: 'up-to-date' }
      return { status: 'downloading', version: result.updateInfo.version, percent: 0 }
    },

    // autoDownload starts downloads during the check, so the service never reaches "available" here.
    download: async () => {
      await updater.downloadUpdate()
    },

    install: () => updater.quitAndInstall()
  }
}
