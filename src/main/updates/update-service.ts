import { DEFAULT_APP_SETTINGS } from '@shared/updates.ts'
import type { UpdateState, UpdateStatus } from '@shared/updates.ts'
import { logger } from '@main/logger.ts'
import type { AppSettingsRepository } from '@main/updates/app-settings-repository.ts'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import type { StatusReporter, UpdateStrategy } from '@main/updates/update-strategy.ts'

export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000
export const CHECK_FAILED_MESSAGE = 'Could not check for updates. Check your connection and try again.'

export interface UpdateService {
  getState: () => UpdateState
  /** Loads the settings, checks once and then every interval. */
  start: () => Promise<void>
  stop: () => void
  /** Concurrent calls share one check; skipped while an update is downloading or ready. */
  check: () => Promise<UpdateState>
  download: () => Promise<UpdateState>
  install: () => void
  setIncludePrereleases: (includePrereleases: boolean) => Promise<UpdateState>
}

interface UpdateServiceDeps {
  /** Null disables updates (development builds). */
  createStrategy: ((report: StatusReporter) => UpdateStrategy) | null
  settingsRepository: AppSettingsRepository
  currentVersion: string
  onState: (state: UpdateState) => void
  intervalMs?: number
  now?: () => Date
}

export function createUpdateService({
  createStrategy,
  settingsRepository,
  currentVersion,
  onState,
  intervalMs = UPDATE_CHECK_INTERVAL_MS,
  now = () => new Date()
}: Readonly<UpdateServiceDeps>): UpdateService {
  let state: UpdateState = {
    status: createStrategy === null ? 'disabled' : 'idle',
    currentVersion,
    lastCheckedAt: null,
    includePrereleases: DEFAULT_APP_SETTINGS.includePrereleases,
    canAutoInstall: false
  }
  let inFlight: Promise<UpdateState> | null = null
  let timer: NodeJS.Timeout | null = null

  function setState(next: UpdateState): void {
    state = next
    onState(state)
  }

  function setStatus(status: UpdateStatus, lastCheckedAt: string | null = state.lastCheckedAt): void {
    setState({
      ...status,
      currentVersion,
      lastCheckedAt,
      includePrereleases: state.includePrereleases,
      canAutoInstall: state.canAutoInstall
    })
  }

  const strategy = createStrategy?.((status) => setStatus(status)) ?? null
  if (strategy !== null) state = { ...state, canAutoInstall: strategy.canAutoInstall }

  function isBusy(): boolean {
    return state.status === 'downloading' || state.status === 'ready' || state.status === 'disabled'
  }

  async function runCheck(activeStrategy: UpdateStrategy): Promise<UpdateState> {
    setStatus({ status: 'checking' })
    let result: UpdateStatus
    try {
      result = await activeStrategy.check(state.includePrereleases)
    } catch (error) {
      logger.warn('Update check failed', error)
      result = { status: 'error', message: CHECK_FAILED_MESSAGE }
    }
    const lastCheckedAt = now().toISOString()
    // The strategy may have pushed a newer status mid-check (e.g. a download started); keep it.
    if (state.status === 'checking') setStatus(result, lastCheckedAt)
    else setState({ ...state, lastCheckedAt })
    return state
  }

  function check(): Promise<UpdateState> {
    if (strategy === null || isBusy()) return Promise.resolve(state)
    inFlight ??= runCheck(strategy).finally(() => {
      inFlight = null
    })
    return inFlight
  }

  return {
    getState: () => state,

    start: async () => {
      if (strategy === null) return
      try {
        const settings = await settingsRepository.find()
        setState({ ...state, includePrereleases: settings.includePrereleases })
      } catch (error) {
        logger.warn('Could not read app settings; using defaults for updates', error)
      }
      await check()
      timer ??= setInterval(() => void check(), intervalMs)
    },

    stop: () => {
      if (timer !== null) clearInterval(timer)
      timer = null
    },

    check,

    download: async () => {
      if (strategy === null || state.status !== 'available') throw new UpdateError('There is no update to download.')
      await strategy.download()
      return state
    },

    install: () => {
      if (strategy === null || state.status !== 'ready') throw new UpdateError('The update is not ready to install yet.')
      strategy.install()
    },

    setIncludePrereleases: async (includePrereleases) => {
      const settings = await settingsRepository.update((current) => ({ ...current, includePrereleases }))
      setState({ ...state, includePrereleases: settings.includePrereleases })
      // A check already running used the old setting; check again once it is done.
      if (inFlight !== null) await inFlight
      return check()
    }
  }
}
