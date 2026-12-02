import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppSettings, UpdateState, UpdateStatus } from '@shared/updates.ts'
import type { AppSettingsRepository } from '@main/updates/app-settings-repository.ts'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import { CHECK_FAILED_MESSAGE, createUpdateService } from '@main/updates/update-service.ts'
import type { StatusReporter, UpdateStrategy } from '@main/updates/update-strategy.ts'

vi.mock('@main/logger.ts', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const NOW = new Date('2026-12-02T10:00:00.000Z')
const INTERVAL_MS = 1000
const AVAILABLE: UpdateStatus = {
  status: 'available',
  version: '1.1.0',
  releaseUrl: 'https://github.com/mikehanssen/gw2-helper/releases/tag/v1.1.0',
  downloadUrl: null
}

function buildSettings(initial: AppSettings = { includePrereleases: false }): AppSettingsRepository {
  let settings = initial
  return {
    find: vi.fn(async () => settings),
    update: vi.fn(async (updater) => {
      settings = updater(settings)
      return settings
    })
  }
}

function buildStrategy(result: UpdateStatus = { status: 'up-to-date' }) {
  let report: StatusReporter = () => undefined
  const strategy: UpdateStrategy = {
    canAutoInstall: true,
    check: vi.fn(async () => result),
    download: vi.fn(async () => undefined),
    install: vi.fn()
  }
  return {
    strategy,
    createStrategy: (reporter: StatusReporter) => {
      report = reporter
      return strategy
    },
    report: (status: UpdateStatus) => report(status)
  }
}

function setup(strategyResult?: UpdateStatus, settings = buildSettings()) {
  const fake = buildStrategy(strategyResult)
  const states: UpdateState[] = []
  const service = createUpdateService({
    createStrategy: fake.createStrategy,
    settingsRepository: settings,
    currentVersion: '1.0.0',
    onState: (state) => states.push(state),
    intervalMs: INTERVAL_MS,
    now: () => NOW
  })
  return { service, states, settings, ...fake }
}

describe('createUpdateService', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('test_noStrategy_isDisabledAndNeverChecks', async () => {
    const service = createUpdateService({
      createStrategy: null,
      settingsRepository: buildSettings(),
      currentVersion: '1.0.0',
      onState: vi.fn()
    })

    await service.start()

    expect(await service.check()).toMatchObject({ status: 'disabled', currentVersion: '1.0.0' })
  })

  it('test_check_success_setsResultAndLastCheckedAt', async () => {
    const { service, states } = setup(AVAILABLE)

    const state = await service.check()

    expect(state).toEqual({
      ...AVAILABLE,
      currentVersion: '1.0.0',
      lastCheckedAt: NOW.toISOString(),
      includePrereleases: false,
      canAutoInstall: true
    })
    expect(states.map((entry) => entry.status)).toEqual(['checking', 'available'])
  })

  it('test_check_failure_reportsFriendlyError', async () => {
    const { service, strategy } = setup()
    vi.mocked(strategy.check).mockRejectedValueOnce(new Error('ECONNRESET with raw details'))

    await expect(service.check()).resolves.toMatchObject({ status: 'error', message: CHECK_FAILED_MESSAGE })
  })

  it('test_check_concurrentCalls_shareOneCheck', async () => {
    const { service, strategy } = setup()

    await Promise.all([service.check(), service.check()])

    expect(strategy.check).toHaveBeenCalledTimes(1)
  })

  it('test_check_statusPushedMidCheck_isKept', async () => {
    const fake = setup()
    vi.mocked(fake.strategy.check).mockImplementationOnce(async () => {
      fake.report({ status: 'ready', version: '1.1.0' })
      return { status: 'downloading', version: '1.1.0', percent: 0 }
    })

    await expect(fake.service.check()).resolves.toMatchObject({ status: 'ready', lastCheckedAt: NOW.toISOString() })
  })

  it('test_check_whileReady_isSkipped', async () => {
    const { service, strategy, report } = setup()
    report({ status: 'ready', version: '1.1.0' })

    await service.check()

    expect(strategy.check).not.toHaveBeenCalled()
  })

  it('test_start_loadsSettingsChecksAndRepeatsOnInterval', async () => {
    const { service, strategy } = setup(undefined, buildSettings({ includePrereleases: true }))

    await service.start()
    expect(strategy.check).toHaveBeenCalledWith(true)

    await vi.advanceTimersByTimeAsync(INTERVAL_MS)
    expect(strategy.check).toHaveBeenCalledTimes(2)

    service.stop()
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 3)
    expect(strategy.check).toHaveBeenCalledTimes(2)
  })

  it('test_setIncludePrereleases_savesAndRechecks', async () => {
    const { service, strategy, settings } = setup()

    const state = await service.setIncludePrereleases(true)

    expect(settings.update).toHaveBeenCalled()
    expect(state.includePrereleases).toBe(true)
    expect(strategy.check).toHaveBeenLastCalledWith(true)
  })

  it('test_download_whenAvailable_delegatesToStrategy', async () => {
    const { service, strategy } = setup(AVAILABLE)
    await service.check()

    await service.download()

    expect(strategy.download).toHaveBeenCalled()
  })

  it('test_download_whenNothingAvailable_throws', async () => {
    const { service, strategy } = setup()

    await expect(service.download()).rejects.toBeInstanceOf(UpdateError)
    expect(strategy.download).not.toHaveBeenCalled()
  })

  it('test_install_onlyWhenReady', () => {
    const { service, strategy, report } = setup()

    expect(() => service.install()).toThrow(UpdateError)
    report({ status: 'ready', version: '1.1.0' })
    service.install()

    expect(strategy.install).toHaveBeenCalledTimes(1)
  })
})
