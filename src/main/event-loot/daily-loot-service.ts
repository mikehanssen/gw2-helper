import type { DailyLoot } from '@shared/event-timers/event-loot.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { ACCOUNT_DATA_TTL_MS } from '@main/cache/ttl-presets.ts'
import { logger } from '@main/logger.ts'

export interface DailyLootService {
  /** World bosses and meta chests looted since daily reset. `force` bypasses the cache. */
  getDaily: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<DailyLoot>
  /** Best-effort for reminders: an unreachable API means "nothing looted" rather than an error. */
  getLootedIdsOrEmpty: (accountId: string) => Promise<ReadonlySet<string>>
  clear: (accountId: string) => void
}

interface DailyLootServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  ttlMs?: number
  now?: () => Date
}

export function createDailyLootService({
  gw2Client,
  getApiKey,
  ttlMs = ACCOUNT_DATA_TTL_MS,
  now = () => new Date()
}: Readonly<DailyLootServiceDeps>): DailyLootService {
  // Never serve yesterday's loot after reset, even inside the TTL.
  const daily = createTtlCache<string, DailyLoot>({ ttlMs, now, notAfter: nextDailyReset })

  async function build(accountId: string): Promise<DailyLoot> {
    const apiKey = await getApiKey(accountId)
    const [worldBosses, mapChests] = await Promise.all([
      gw2Client.getAccountWorldBosses(apiKey),
      gw2Client.getAccountMapChests(apiKey)
    ])
    return { fetchedAt: now().toISOString(), lootedIds: [...worldBosses, ...mapChests] }
  }

  const getDaily: DailyLootService['getDaily'] = (accountId, options) =>
    daily.getOrLoad(accountId, () => build(accountId), options)

  return {
    getDaily,
    getLootedIdsOrEmpty: async (accountId) => {
      try {
        return new Set((await getDaily(accountId)).lootedIds)
      } catch (error) {
        logger.warn('Could not load daily loot for reminders', error)
        return new Set()
      }
    },
    clear: (accountId) => {
      daily.delete(accountId)
    }
  }
}
