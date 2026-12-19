import type { ItemRef } from '@shared/characters.ts'
import type { InventoryEntry, ItemLocation } from '@shared/inventory.ts'
import { COPPER_PER_GOLD } from '@shared/legendary/tracker-types.ts'

/** The Trading Post keeps 15% of a sale: 5% listing fee plus 10% exchange fee. */
export const TRADING_POST_PAYOUT = 0.85

/** Salvageable gear whose instant-sell payout reaches this is worth more on the Trading Post. */
export const SALVAGE_SELL_THRESHOLD_COPPER = 1 * COPPER_PER_GOLD

export const CLEANUP_GROUPS = ['sell', 'salvage', 'consume'] as const
export type CleanupGroup = (typeof CLEANUP_GROUPS)[number]

export type CleanupAction = 'trading-post' | 'vendor' | 'salvage' | 'open' | 'consume'

/** Classification fields from `/v2/items`; `null`/absent when the API omits them. */
export interface ItemClassification {
  type: string | null
  flags: readonly string[]
  vendorValue: number | null
  detailsType: string | null
}

export interface ItemPriceQuote {
  /** Highest buy order (instant-sell price) in copper. */
  buy: number
  /** Lowest sell listing in copper. */
  sell: number
}

export interface CleanupSuggestion extends ItemRef {
  /** Units in bags, bank and shared slots; equipped gear and material storage are never counted. */
  count: number
  locations: ItemLocation[]
  action: CleanupAction
  reason: string
  /** Total coin the action yields for all units, in copper; `null` when not estimated (salvage, opening). */
  estimatedValue: number | null
  /** Caveat the player should check before acting, e.g. possible binding. */
  note: string | null
}

export interface CleanupGroupResult {
  group: CleanupGroup
  suggestions: CleanupSuggestion[]
  /** Sum of the estimated values in copper. */
  totalValue: number
}

export interface CleanupPlan {
  /** When the underlying inventory index was fetched. */
  fetchedAt: string
  groups: CleanupGroupResult[]
}

export interface CleanupPlanInput {
  fetchedAt: string
  entries: readonly InventoryEntry[]
  classifications: ReadonlyMap<number, ItemClassification>
  prices: ReadonlyMap<number, ItemPriceQuote>
  /** Items the player wants left alone. */
  keepItemIds?: ReadonlySet<number>
}

const CANDIDATE_LOCATION_KINDS: ReadonlySet<ItemLocation['kind']> = new Set(['character', 'bank', 'shared'])
const NEVER_SUGGESTED_RARITIES: ReadonlySet<string> = new Set(['Ascended', 'Legendary'])
const SALVAGEABLE_RARITIES: ReadonlySet<string> = new Set(['Fine', 'Masterwork', 'Rare', 'Exotic'])
const GEAR_TYPES: ReadonlySet<string> = new Set(['Armor', 'Weapon', 'Trinket', 'Back'])
/** Consumables worth using up; food and utilities are left alone because players keep them on purpose. */
const CONSUMABLE_DETAIL_TYPES: ReadonlySet<string> = new Set(['Booster', 'Currency', 'Unlock'])
const BOUND_FLAGS: readonly string[] = ['AccountBound', 'SoulbindOnAcquire']
const BIND_ON_USE_FLAGS: readonly string[] = ['AccountBindOnUse', 'SoulBindOnUse']

const BIND_ON_USE_NOTE = 'Binds on use: a copy that was ever equipped is bound and can no longer be sold on the Trading Post.'

interface Candidate {
  entry: InventoryEntry
  item: ItemClassification
  price: ItemPriceQuote | null
  count: number
  locations: ItemLocation[]
}

type Classified = Pick<CleanupSuggestion, 'action' | 'reason' | 'estimatedValue' | 'note'>

const ACTION_GROUPS: Readonly<Record<CleanupAction, CleanupGroup>> = {
  'trading-post': 'sell',
  vendor: 'sell',
  salvage: 'salvage',
  open: 'consume',
  consume: 'consume'
}

function hasAnyFlag(item: Readonly<Pick<ItemClassification, 'flags'>>, flags: readonly string[]): boolean {
  return flags.some((flag) => item.flags.includes(flag))
}

type SaleFields = Pick<ItemClassification, 'flags' | 'vendorValue'>

export function canVendor(item: Readonly<SaleFields>): boolean {
  return !item.flags.includes('NoSell') && (item.vendorValue ?? 0) > 0
}

/** Has a Trading Post price and is not possibly bound, so it can safely be listed. */
export function isTradingPostSellable(item: Readonly<SaleFields>, price: Readonly<ItemPriceQuote> | null): boolean {
  return price !== null && !hasAnyFlag(item, BOUND_FLAGS) && !hasAnyFlag(item, BIND_ON_USE_FLAGS)
}

function canSellOnTradingPost(candidate: Candidate): boolean {
  return isTradingPostSellable(candidate.item, candidate.price)
}

function tradingPostPayout(candidate: Candidate): number {
  return Math.floor((candidate.price?.buy ?? 0) * TRADING_POST_PAYOUT) * candidate.count
}

function vendorPayout(candidate: Candidate): number {
  return (candidate.item.vendorValue ?? 0) * candidate.count
}

/** The better of the Trading Post and the vendor, or `null` when neither buys it. */
function bestSale(candidate: Candidate, reason: string): Classified | null {
  const tradingPost = canSellOnTradingPost(candidate) ? tradingPostPayout(candidate) : 0
  const vendor = canVendor(candidate.item) ? vendorPayout(candidate) : 0
  if (tradingPost === 0 && vendor === 0) return null
  return tradingPost > vendor
    ? { action: 'trading-post', reason, estimatedValue: tradingPost, note: null }
    : { action: 'vendor', reason, estimatedValue: vendor, note: null }
}

function classifyGear(candidate: Candidate): Classified | null {
  const { item, entry } = candidate
  const isSalvageable = SALVAGEABLE_RARITIES.has(entry.rarity ?? '') && !item.flags.includes('NoSalvage')

  if (canSellOnTradingPost(candidate) && tradingPostPayout(candidate) >= SALVAGE_SELL_THRESHOLD_COPPER * candidate.count) {
    return { action: 'trading-post', reason: 'Sells for more than salvaging is likely to yield', estimatedValue: tradingPostPayout(candidate), note: null }
  }
  if (isSalvageable) {
    const note = hasAnyFlag(item, BIND_ON_USE_FLAGS) ? BIND_ON_USE_NOTE : null
    return { action: 'salvage', reason: `Unused ${entry.rarity?.toLowerCase()} gear`, estimatedValue: null, note }
  }
  return bestSale(candidate, 'Unused gear that cannot be salvaged')
}

function classify(candidate: Candidate): Classified | null {
  const { item, entry } = candidate
  if (entry.rarity === 'Junk') return bestSale(candidate, 'Junk is only worth its vendor price')
  if (item.type === 'Container') {
    return { action: 'open', reason: 'Containers take up a slot until opened', estimatedValue: null, note: null }
  }
  if (item.type === 'Consumable' && CONSUMABLE_DETAIL_TYPES.has(item.detailsType ?? '')) {
    return { action: 'consume', reason: 'Use it to free the slot', estimatedValue: null, note: null }
  }
  if (GEAR_TYPES.has(item.type ?? '')) return classifyGear(candidate)
  return null
}

function toCandidate(input: Readonly<CleanupPlanInput>, entry: InventoryEntry): Candidate | null {
  const item = input.classifications.get(entry.itemId)
  if (!item || input.keepItemIds?.has(entry.itemId) || NEVER_SUGGESTED_RARITIES.has(entry.rarity ?? '')) return null
  const locations = entry.locations.filter((location) => CANDIDATE_LOCATION_KINDS.has(location.kind))
  const count = locations.reduce((sum, location) => sum + location.count, 0)
  if (count === 0) return null
  return { entry, item, price: input.prices.get(entry.itemId) ?? null, count, locations }
}

function compareSuggestions(a: CleanupSuggestion, b: CleanupSuggestion): number {
  return (b.estimatedValue ?? 0) - (a.estimatedValue ?? 0) || a.name.localeCompare(b.name)
}

/** Suggests what to sell, salvage or use up from bags, bank and shared slots. Pure: no I/O, inputs untouched. */
export function buildCleanupPlan(input: Readonly<CleanupPlanInput>): CleanupPlan {
  const suggestions: CleanupSuggestion[] = []
  for (const entry of input.entries) {
    const candidate = toCandidate(input, entry)
    const classified = candidate ? classify(candidate) : null
    if (!candidate || !classified) continue
    const { itemId, name, icon, rarity } = entry
    suggestions.push({ itemId, name, icon, rarity, count: candidate.count, locations: candidate.locations, ...classified })
  }

  const groups = CLEANUP_GROUPS.map((group) => {
    const inGroup = suggestions.filter((suggestion) => ACTION_GROUPS[suggestion.action] === group).sort(compareSuggestions)
    return {
      group,
      suggestions: inGroup,
      totalValue: inGroup.reduce((sum, suggestion) => sum + (suggestion.estimatedValue ?? 0), 0)
    }
  })
  return { fetchedAt: input.fetchedAt, groups }
}

/** Item IDs whose Trading Post price could change a suggestion: tradable-looking gear and junk. */
export function itemIdsNeedingPrices(
  entries: readonly InventoryEntry[],
  classifications: ReadonlyMap<number, ItemClassification>
): number[] {
  return entries
    .filter((entry) => {
      const item = classifications.get(entry.itemId)
      if (!item || hasAnyFlag(item, BOUND_FLAGS) || hasAnyFlag(item, BIND_ON_USE_FLAGS)) return false
      if (NEVER_SUGGESTED_RARITIES.has(entry.rarity ?? '')) return false
      if (!entry.locations.some((location) => CANDIDATE_LOCATION_KINDS.has(location.kind))) return false
      return entry.rarity === 'Junk' || GEAR_TYPES.has(item.type ?? '')
    })
    .map((entry) => entry.itemId)
}
