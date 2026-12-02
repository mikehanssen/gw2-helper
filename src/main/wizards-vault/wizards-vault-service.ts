import { nextDailyReset, nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import type { WizardsVaultMeta, WizardsVaultOverview, WizardsVaultPeriod } from '@shared/wizards-vault.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { WizardsVaultProgress } from '@main/gw2/gw2-schemas.ts'

/** The API itself caches account endpoints for about this long. */
const DEFAULT_TTL_MS = 5 * 60 * 1000

export interface WizardsVaultService {
  /** Daily, weekly and special objectives. `force` bypasses the cache. */
  getOverview: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<WizardsVaultOverview>
  clear: (accountId: string) => void
}

interface WizardsVaultServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  ttlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  expiresAt: number
}

function toMeta(progress: Readonly<WizardsVaultProgress>): WizardsVaultMeta | null {
  if (progress.meta_progress_complete === undefined) return null
  return {
    progressCurrent: Math.max(0, progress.meta_progress_current ?? 0),
    progressComplete: Math.max(0, progress.meta_progress_complete),
    rewardAcclaim: Math.max(0, progress.meta_reward_astral ?? 0),
    isClaimed: progress.meta_reward_claimed ?? false
  }
}

function toPeriod(progress: Readonly<WizardsVaultProgress>): WizardsVaultPeriod {
  return {
    meta: toMeta(progress),
    objectives: progress.objectives.map((objective) => ({
      id: objective.id,
      title: objective.title,
      track: objective.track,
      acclaim: Math.max(0, objective.acclaim),
      progressCurrent: Math.max(0, objective.progress_current),
      progressComplete: Math.max(0, objective.progress_complete),
      isClaimed: objective.claimed
    }))
  }
}

export function createWizardsVaultService({
  gw2Client,
  getApiKey,
  ttlMs = DEFAULT_TTL_MS,
  now = () => new Date()
}: Readonly<WizardsVaultServiceDeps>): WizardsVaultService {
  const overviews = new Map<string, Cached<WizardsVaultOverview>>()

  async function build(accountId: string): Promise<WizardsVaultOverview> {
    const apiKey = await getApiKey(accountId)
    const [daily, weekly, special] = await Promise.all([
      gw2Client.getWizardsVaultDaily(apiKey),
      gw2Client.getWizardsVaultWeekly(apiKey),
      gw2Client.getWizardsVaultSpecial(apiKey)
    ])
    return {
      fetchedAt: now().toISOString(),
      daily: toPeriod(daily),
      weekly: toPeriod(weekly),
      special: toPeriod(special)
    }
  }

  return {
    getOverview: async (accountId, options = {}) => {
      const cached = overviews.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.value
      const value = await build(accountId)
      // Never serve the previous period's objectives after a reset, even inside the TTL.
      const nextReset = Math.min(nextDailyReset(now()).getTime(), nextWeeklyReset(now()).getTime())
      overviews.set(accountId, { value, expiresAt: Math.min(now().getTime() + ttlMs, nextReset) })
      return value
    },
    clear: (accountId) => {
      overviews.delete(accountId)
    }
  }
}
