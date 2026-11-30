import { collectTrackedIds } from '@shared/legendary/sets/index.ts'
import type { TrackedIds } from '@shared/legendary/sets/index.ts'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Gw2Character, ItemSlots, ItemStack } from '@main/gw2/gw2-schemas.ts'
import { logger } from '@main/logger.ts'

/** The GW2 API caches account endpoints for about five minutes, so refetching sooner gains nothing. */
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000

export interface ProgressService {
  /** `force` bypasses the cache (the user pressed refresh). */
  getSnapshot: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<ProgressSnapshot>
  clear: (accountId: string) => void
}

interface ProgressServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  /** Called after every fresh fetch, e.g. to keep daily history. Failures never fail the sync. */
  onSnapshot?: (accountId: string, snapshot: ProgressSnapshot) => Promise<void>
  trackedIds?: TrackedIds
  cacheTtlMs?: number
  now?: () => Date
}

function filterCounts(
  entries: Iterable<readonly [number, number]>,
  tracked: ReadonlySet<number>
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const [id, count] of entries) {
    if (tracked.has(id)) counts[String(id)] = (counts[String(id)] ?? 0) + count
  }
  return counts
}

function toEntries(stacks: readonly (ItemStack | null)[]): Array<readonly [number, number]> {
  return stacks.flatMap((stack) => (stack ? [[stack.id, stack.count] as const] : []))
}

function characterStacks(characters: readonly Gw2Character[]): ItemSlots {
  return characters.flatMap((character) => [
    ...(character.bags ?? []).flatMap((bag) => bag?.inventory ?? []),
    ...character.equipment.map((item) => ({ id: item.id, count: 1 }))
  ])
}

type EndpointStatus = ProgressSnapshot['endpoints'][string]

/** Resolves to the fallback on failure, recording the outcome so one bad endpoint doesn't fail the sync. */
async function settle<T>(
  name: string,
  request: Promise<T>,
  fallback: T,
  statuses: Record<string, EndpointStatus>,
  errors: unknown[]
): Promise<T> {
  try {
    const result = await request
    statuses[name] = 'ok'
    return result
  } catch (error) {
    statuses[name] = 'error'
    errors.push(error)
    return fallback
  }
}

function highestCraftingRatings(characters: readonly Gw2Character[]): Record<string, number> {
  const ratings: Record<string, number> = {}
  for (const { discipline, rating } of characters.flatMap((character) => character.crafting)) {
    ratings[discipline] = Math.max(ratings[discipline] ?? 0, rating)
  }
  return ratings
}

export function createProgressService({
  gw2Client,
  getApiKey,
  onSnapshot = async () => undefined,
  trackedIds = collectTrackedIds(),
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  now = () => new Date()
}: Readonly<ProgressServiceDeps>): ProgressService {
  const cache = new Map<string, { snapshot: ProgressSnapshot; expiresAt: number }>()

  async function fetchSnapshot(apiKey: string): Promise<ProgressSnapshot> {
    const endpoints: Record<string, EndpointStatus> = {}
    const errors: unknown[] = []
    const get = <T>(name: string, request: Promise<T>, fallback: T) => settle(name, request, fallback, endpoints, errors)

    const [materials, bank, sharedInventory, characters, wallet, achievements, masteries, recipes, armory] =
      await Promise.all([
        get('materials', gw2Client.getMaterials(apiKey), []),
        get('bank', gw2Client.getBank(apiKey), []),
        get('inventory', gw2Client.getSharedInventory(apiKey), []),
        get('characters', gw2Client.getCharacters(apiKey), []),
        get('wallet', gw2Client.getWallet(apiKey), []),
        get('achievements', gw2Client.getAccountAchievements(apiKey), []),
        get('masteries', gw2Client.getAccountMasteries(apiKey), []),
        get('recipes', gw2Client.getAccountRecipes(apiKey), []),
        get('legendaryarmory', gw2Client.getLegendaryArmory(apiKey), [])
      ])
    if (errors.length === Object.keys(endpoints).length) throw errors[0]

    const allStacks = [...materials, ...bank, ...sharedInventory, ...characterStacks(characters)]

    return {
      fetchedAt: now().toISOString(),
      items: filterCounts(toEntries(allStacks), trackedIds.items),
      currencies: filterCounts(
        wallet.map((entry) => [entry.id, entry.value] as const),
        trackedIds.currencies
      ),
      achievements: Object.fromEntries(
        achievements
          .filter((entry) => trackedIds.achievements.has(entry.id))
          .map((entry) => [
            String(entry.id),
            { current: entry.current ?? 0, max: entry.max ?? 0, done: entry.done, bits: entry.bits ?? [] }
          ])
      ),
      masteries: Object.fromEntries(
        masteries.flatMap((entry) =>
          trackedIds.masteries.has(entry.id) && entry.level !== undefined ? [[String(entry.id), entry.level]] : []
        )
      ),
      recipes: recipes.filter((id) => trackedIds.recipes.has(id)),
      legendaries: armory.filter((entry) => trackedIds.legendaries.has(entry.id)).map((entry) => entry.id),
      crafting: highestCraftingRatings(characters),
      endpoints
    }
  }

  return {
    getSnapshot: async (accountId, options = {}) => {
      const cached = cache.get(accountId)
      if (!options.force && cached && cached.expiresAt > now().getTime()) return cached.snapshot

      const snapshot = await fetchSnapshot(await getApiKey(accountId))
      const isComplete = Object.values(snapshot.endpoints).every((status) => status === 'ok')
      // Partial snapshots are neither cached nor kept as history: missing counts would read as zero stock.
      if (!isComplete) return snapshot

      cache.set(accountId, { snapshot, expiresAt: now().getTime() + cacheTtlMs })
      await onSnapshot(accountId, snapshot).catch((error: unknown) =>
        logger.warn('Could not record progress history', error)
      )
      return snapshot
    },

    clear: (accountId) => {
      cache.delete(accountId)
    }
  }
}
