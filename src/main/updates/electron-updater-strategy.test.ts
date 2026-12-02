import { EventEmitter } from 'node:events'
import type { AppUpdater } from 'electron-updater'
import { describe, expect, it, vi } from 'vitest'
import type { UpdateStatus } from '@shared/updates.ts'
import { DOWNLOAD_FAILED_MESSAGE, createElectronUpdaterStrategy } from '@main/updates/electron-updater-strategy.ts'

vi.mock('@main/logger.ts', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

interface FakeUpdater extends EventEmitter {
  autoDownload: boolean
  autoInstallOnAppQuit: boolean
  allowPrerelease: boolean
  allowDowngrade: boolean
  logger: unknown
  checkForUpdates: ReturnType<typeof vi.fn>
  downloadUpdate: ReturnType<typeof vi.fn>
  quitAndInstall: ReturnType<typeof vi.fn>
}

function setup(checkResult: unknown = null) {
  const updater = Object.assign(new EventEmitter(), {
    autoDownload: false,
    autoInstallOnAppQuit: false,
    allowPrerelease: false,
    allowDowngrade: true,
    logger: null,
    checkForUpdates: vi.fn(async () => checkResult),
    downloadUpdate: vi.fn(async () => []),
    quitAndInstall: vi.fn()
  }) as FakeUpdater
  const reports: UpdateStatus[] = []
  const strategy = createElectronUpdaterStrategy(updater as unknown as AppUpdater, (status) => reports.push(status))
  return { updater, strategy, reports }
}

describe('createElectronUpdaterStrategy', () => {
  it('test_create_configuresBackgroundDownloadAndInstallOnQuit', () => {
    const { updater, strategy } = setup()

    expect(updater.autoDownload).toBe(true)
    expect(updater.autoInstallOnAppQuit).toBe(true)
    expect(strategy.canAutoInstall).toBe(true)
  })

  it('test_check_appliesPrereleaseSettingAndBlocksDowngrade', async () => {
    const { updater, strategy } = setup()

    await strategy.check(true)

    expect(updater.allowPrerelease).toBe(true)
    expect(updater.allowDowngrade).toBe(false)
  })

  it('test_check_noUpdate_returnsUpToDate', async () => {
    const { strategy } = setup({ isUpdateAvailable: false, updateInfo: { version: '1.0.0' } })

    await expect(strategy.check(false)).resolves.toEqual({ status: 'up-to-date' })
  })

  it('test_check_update_returnsDownloading', async () => {
    const { strategy } = setup({ isUpdateAvailable: true, updateInfo: { version: '1.1.0' } })

    await expect(strategy.check(false)).resolves.toEqual({ status: 'downloading', version: '1.1.0', percent: 0 })
  })

  it('test_events_reportProgressAndReady', () => {
    const { updater, reports } = setup()

    updater.emit('update-available', { version: '1.1.0' })
    updater.emit('download-progress', { percent: 42.6 })
    updater.emit('update-downloaded', { version: '1.1.0' })

    expect(reports).toEqual([
      { status: 'downloading', version: '1.1.0', percent: 0 },
      { status: 'downloading', version: '1.1.0', percent: 43 },
      { status: 'ready', version: '1.1.0' }
    ])
  })

  it('test_errorDuringDownload_reportsError', () => {
    const { updater, reports } = setup()

    updater.emit('update-available', { version: '1.1.0' })
    updater.emit('error', new Error('network'))

    expect(reports.at(-1)).toEqual({ status: 'error', message: DOWNLOAD_FAILED_MESSAGE })
  })

  it('test_errorDuringCheck_isLeftToTheService', () => {
    const { updater, reports } = setup()

    updater.emit('error', new Error('offline'))

    expect(reports).toEqual([])
  })

  it('test_install_quitsAndInstalls', () => {
    const { updater, strategy } = setup()

    strategy.install()

    expect(updater.quitAndInstall).toHaveBeenCalled()
  })
})
