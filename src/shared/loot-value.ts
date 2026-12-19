import { z } from 'zod'
import { TRADING_POST_PAYOUT, canVendor, isTradingPostSellable } from '@shared/inventory-cleanup.ts'
import type { ItemChanges } from '@shared/item-session.ts'

export const VALUATION_MODES = ['instant-sell', 'listing', 'vendor'] as const
export const valuationModeSchema = z.enum(VALUATION_MODES)
export type ValuationMode = z.infer<typeof valuationModeSchema>

const MS_PER_HOUR = 60 * 60 * 1000
/** Shorter sessions would turn a single drop into an absurd hourly rate. */
const MIN_RATE_DURATION_MS = 60 * 1000

/** What an item could be sold for, saved with a session when it stops so its value never drifts. */
export const itemValueInputSchema = z.object({
  /** Highest buy order in copper; null when the item has no Trading Post price. */
  buy: z.number().int().nonnegative().nullable(),
  /** Lowest sell listing in copper; null when the item has no Trading Post price. */
  sell: z.number().int().nonnegative().nullable(),
  vendorValue: z.number().int().nonnegative().nullable(),
  flags: z.array(z.string())
})

/** Keyed by item ID (object keys are strings in JSON). */
export const itemValuesSchema = z.record(z.string(), itemValueInputSchema)

export type ItemValueInput = z.infer<typeof itemValueInputSchema>
export type ItemValues = z.infer<typeof itemValuesSchema>

export type ValueBasis = 'trading-post' | 'vendor' | 'none'

export interface ItemValue {
  /** Copper per unit after Trading Post fees. */
  unitValue: number
  /** Unit value × change in count; negative for items used up or sold. */
  total: number
  basis: ValueBasis
}

export interface ItemChangeValuation {
  byItemId: ReadonlyMap<number, ItemValue>
  /** Net value of every item change in copper. */
  itemTotal: number
}

function tradingPostUnitValue(input: Readonly<ItemValueInput>, mode: ValuationMode): number {
  const price = mode === 'instant-sell' ? input.buy : input.sell
  return Math.floor((price ?? 0) * TRADING_POST_PAYOUT)
}

/** Trading Post when the mode and the item allow it, else the vendor; bound and no-sell items fall through. */
export function unitValue(input: Readonly<ItemValueInput>, mode: ValuationMode): Omit<ItemValue, 'total'> {
  const quote = input.buy === null || input.sell === null ? null : { buy: input.buy, sell: input.sell }
  if (mode !== 'vendor' && isTradingPostSellable(input, quote)) {
    const value = tradingPostUnitValue(input, mode)
    if (value > 0) return { unitValue: value, basis: 'trading-post' }
  }
  if (canVendor(input)) return { unitValue: input.vendorValue ?? 0, basis: 'vendor' }
  return { unitValue: 0, basis: 'none' }
}

/**
 * Values every item change. A move between bags and material storage nets to zero, since both sides are valued.
 * Items without a saved value count as 0.
 */
export function valueItemChanges(
  itemChanges: Readonly<ItemChanges>,
  values: Readonly<ItemValues>,
  mode: ValuationMode
): ItemChangeValuation {
  const byItemId = new Map<number, ItemValue>()
  let itemTotal = 0
  for (const change of [...itemChanges.inventory, ...itemChanges.materials]) {
    const input = values[String(change.itemId)]
    const unit = input ? unitValue(input, mode) : { unitValue: 0, basis: 'none' as const }
    const delta = change.after - change.before
    const previous = byItemId.get(change.itemId)
    const total = (previous?.total ?? 0) + unit.unitValue * delta
    byItemId.set(change.itemId, { ...unit, total })
    itemTotal += unit.unitValue * delta
  }
  return { byItemId, itemTotal }
}

/** Copper per hour, or null for sessions too short to give a meaningful rate. */
export function goldPerHour(totalCopper: number, startedAt: string, endedAt: string): number | null {
  const durationMs = new Date(endedAt).getTime() - new Date(startedAt).getTime()
  if (!(durationMs >= MIN_RATE_DURATION_MS)) return null
  return Math.round((totalCopper * MS_PER_HOUR) / durationMs)
}
