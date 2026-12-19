import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import { buildRaidWings } from '@shared/raids.ts'
import type { WeeklyRaids } from '@shared/raids.ts'
import { createTtlCache, createTtlValue } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Raid } from '@main/gw2/gw2-schemas.ts'
import { ACCOUNT_DATA_TTL_MS, GAME_DEFINITIONS_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_PROGRESS_TTL_MS = ACCOUNT_DATA_TTL_MS
const DEFINITIONS_TTL_MS = GAME_DEFINITIONS_TTL_MS

export interface WeeklyRaidsService {
  /** Every raid wing with the account's clears this week. `force` bypasses the progress cache. */
  getWeekly: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<WeeklyRaids>
  clear: (accountId: string) => void
}

interface WeeklyRaidsServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  progressTtlMs?: number
  now?: () => Date
}

export function createWeeklyRaidsService({
  gw2Client,
  getApiKey,
  progressTtlMs = DEFAULT_PROGRESS_TTL_MS,
  now = () => new Date()
}: Readonly<WeeklyRaidsServiceDeps>): WeeklyRaidsService {
  // Definitions are the same for every account.
  const definitions = createTtlValue<Raid[]>({ ttlMs: DEFINITIONS_TTL_MS, now })
  // Never serve last week's clears after reset, even inside the TTL.
  const weeklies = createTtlCache<string, WeeklyRaids>({ ttlMs: progressTtlMs, now, notAfter: nextWeeklyReset })

  function getDefinitions(): Promise<Raid[]> {
    return definitions.getOrLoad(() => gw2Client.getRaids())
  }

  async function build(accountId: string): Promise<WeeklyRaids> {
    const apiKey = await getApiKey(accountId)
    const [raids, cleared] = await Promise.all([getDefinitions(), gw2Client.getAccountRaids(apiKey)])
    return { fetchedAt: now().toISOString(), wings: buildRaidWings(raids, new Set(cleared)) }
  }

  return {
    getWeekly: (accountId, options) => weeklies.getOrLoad(accountId, () => build(accountId), options),
    clear: (accountId) => {
      weeklies.delete(accountId)
    }
  }
}
