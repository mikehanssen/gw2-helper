import { z } from 'zod'

/**
 * How a miniature is obtained. A mini that is both sold for gems and tradable counts as `gold`,
 * since anyone can buy it from the Trading Post.
 */
export const MINI_SOURCES = ['earned', 'gems', 'gold'] as const
export type MiniSource = (typeof MINI_SOURCES)[number]

export const MINI_COST_METHODS = ['vendor', 'forge'] as const
export type MiniCostMethod = (typeof MINI_COST_METHODS)[number]

/** A cost that cannot be paid in gold: karma, laurels, an untradable ingredient… */
export const costPartSchema = z.object({ name: z.string(), amount: z.number().positive() })

/** One way to get a mini: buy it from a vendor or combine ingredients in the Mystic Forge. */
export const miniCostSchema = z.object({
  method: z.enum(MINI_COST_METHODS),
  /** Coin costs plus Trading Post instant-buy prices of tradable ingredients and item currencies. */
  copper: z.number().int().nonnegative(),
  other: z.array(costPartSchema)
})

export const miniatureSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  icon: z.string(),
  /** In-game collection sort order. */
  order: z.number().int(),
  isUnlocked: z.boolean(),
  source: z.enum(MINI_SOURCES),
  /** Trading Post instant-buy price in copper; null when nobody is selling it. */
  price: z.number().int().nonnegative().nullable(),
  /** Every known vendor offer and Mystic Forge recipe; empty when the wiki lists none. */
  costs: z.array(miniCostSchema)
})

export const miniOverviewSchema = z.object({
  fetchedAt: z.string(),
  minis: z.array(miniatureSchema),
  /** False when the wiki could not be reached, so Gem Store minis are counted as earned. */
  hasGemStoreData: z.boolean(),
  /** False when vendor and recipe costs could not be loaded from the wiki. */
  hasCostData: z.boolean()
})

export type Miniature = z.infer<typeof miniatureSchema>
export type MiniOverview = z.infer<typeof miniOverviewSchema>
export type CostPart = z.infer<typeof costPartSchema>
export type MiniCost = z.infer<typeof miniCostSchema>

export type MiniStatusFilter = 'all' | 'unlocked' | 'locked'
export type MiniSort = 'price' | 'game' | 'name'

export interface MiniFilter {
  query: string
  status: MiniStatusFilter
  sort: MiniSort
}

export interface MiniSourceGroup {
  source: MiniSource
  minis: Miniature[]
}

function byGameOrder(a: Miniature, b: Miniature): number {
  return a.order - b.order || a.id - b.id
}

/** Most expensive first; unpriced minis (not for sale) go last and keep game order. */
function byPriceDescending(a: Miniature, b: Miniature): number {
  if (a.price === b.price) return byGameOrder(a, b)
  if (a.price === null) return 1
  if (b.price === null) return -1
  return b.price - a.price
}

const COMPARATORS: Readonly<Record<MiniSort, (a: Miniature, b: Miniature) => number>> = {
  price: byPriceDescending,
  game: byGameOrder,
  name: (a, b) => a.name.localeCompare(b.name)
}

function matchesStatus(mini: Miniature, status: MiniStatusFilter): boolean {
  if (status === 'unlocked') return mini.isUnlocked
  if (status === 'locked') return !mini.isUnlocked
  return true
}

/** Name search (case-insensitive), unlocked/locked filter, then the chosen order. */
export function filterMinis(minis: readonly Miniature[], filter: Readonly<MiniFilter>): Miniature[] {
  const needle = filter.query.trim().toLocaleLowerCase()
  return minis
    .filter((mini) => matchesStatus(mini, filter.status))
    .filter((mini) => needle === '' || mini.name.toLocaleLowerCase().includes(needle))
    .sort(COMPARATORS[filter.sort])
}

/** One group per source in `MINI_SOURCES` order, keeping each group's input order; empty groups included. */
export function groupMinisBySource(minis: readonly Miniature[]): MiniSourceGroup[] {
  return MINI_SOURCES.map((source) => ({ source, minis: minis.filter((mini) => mini.source === source) }))
}

/** Copper needed to buy every locked mini that is currently for sale on the Trading Post. */
export function goldToComplete(minis: readonly Miniature[]): number {
  return minis.reduce((total, mini) => total + (mini.isUnlocked ? 0 : (mini.price ?? 0)), 0)
}

/** Gold-only costs win; otherwise the fewest non-gold parts, then the least gold. */
export function compareCosts(a: Readonly<MiniCost>, b: Readonly<MiniCost>): number {
  return a.other.length - b.other.length || a.copper - b.copper
}

export function cheapestCost(costs: readonly MiniCost[]): MiniCost | null {
  return costs.reduce<MiniCost | null>((best, cost) => (best === null || compareCosts(cost, best) < 0 ? cost : best), null)
}

/** Gold part of the cheapest way to get every locked mini; non-gold parts (karma, tickets…) are not counted. */
export function goldCostToComplete(minis: readonly Miniature[]): number {
  return minis.reduce((total, mini) => total + (mini.isUnlocked ? 0 : (cheapestCost(mini.costs)?.copper ?? 0)), 0)
}
