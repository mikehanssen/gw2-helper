import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import { buildRaidWings } from '@shared/raids.ts'
import type { WeeklyRaids } from '@shared/raids.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Raid } from '@main/gw2/gw2-schemas.ts'

/** The API itself caches account endpoints for about this long. */
const DEFAULT_PROGRESS_TTL_MS = 5 * 60 * 1000
/** Raid definitions only change when a new wing is released. */
const DEFINITIONS_TTL_MS = 24 * 60 * 60 * 1000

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

interface Cached<T> {
  value: T
  expiresAt: number
}

export function createWeeklyRaidsService({
  gw2Client,
  getApiKey,
  progressTtlMs = DEFAULT_PROGRESS_TTL_MS,
  now = () => new Date()
}: Readonly<WeeklyRaidsServiceDeps>): WeeklyRaidsService {
  // Definitions are the same for every account.
  let definitions: Cached<Raid[]> | null = null
  const weeklies = new Map<string, Cached<WeeklyRaids>>()

  async function getDefinitions(): Promise<Raid[]> {
    if (definitions && definitions.expiresAt > now().getTime()) return definitions.value
    const raids = await gw2Client.getRaids()
    definitions = { value: raids, expiresAt: now().getTime() + DEFINITIONS_TTL_MS }
    return raids
  }

  async function build(accountId: string): Promise<WeeklyRaids> {
    const apiKey = await getApiKey(accountId)
    const [raids, cleared] = await Promise.all([getDefinitions(), gw2Client.getAccountRaids(apiKey)])
    return { fetchedAt: now().toISOString(), wings: buildRaidWings(raids, new Set(cleared)) }
  }

  return {
    getWeekly: async (accountId, options = {}) => {
      const cached = weeklies.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.value
      const value = await build(accountId)
      // Never serve last week's clears after reset, even inside the TTL.
      const expiresAt = Math.min(now().getTime() + progressTtlMs, nextWeeklyReset(now()).getTime())
      weeklies.set(accountId, { value, expiresAt })
      return value
    },
    clear: (accountId) => {
      weeklies.delete(accountId)
    }
  }
}
