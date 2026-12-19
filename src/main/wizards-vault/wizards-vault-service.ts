import { nextDailyReset, nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import type { WizardsVaultMeta, WizardsVaultOverview, WizardsVaultPeriod } from '@shared/wizards-vault.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { WizardsVaultProgress } from '@main/gw2/gw2-schemas.ts'
import { ACCOUNT_DATA_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_TTL_MS = ACCOUNT_DATA_TTL_MS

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
  // Never serve the previous period's objectives after a reset, even inside the TTL.
  const overviews = createTtlCache<string, WizardsVaultOverview>({
    ttlMs,
    now,
    notAfter: (current) => new Date(Math.min(nextDailyReset(current).getTime(), nextWeeklyReset(current).getTime()))
  })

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
    getOverview: (accountId, options) => overviews.getOrLoad(accountId, () => build(accountId), options),
    clear: (accountId) => {
      overviews.delete(accountId)
    }
  }
}
