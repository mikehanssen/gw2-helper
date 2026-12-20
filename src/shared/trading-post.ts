import { z } from 'zod'

/** Coin the account holds at one moment, wherever it sits. */
export const coinHoldingsSchema = z.object({
  wallet: z.number().int().nonnegative(),
  /** Coin waiting in the Trading Post delivery box (sales not yet picked up). */
  delivery: z.number().int().nonnegative(),
  /** Coin held by open buy orders, which the Trading Post took when the order was placed. */
  buyOrders: z.number().int().nonnegative()
})

/** A completed Trading Post buy or sale. */
export const tradingPostTradeSchema = z.object({
  itemId: z.number().int(),
  quantity: z.number().int().positive(),
  /** Copper per unit; for sales before the 15% fees. */
  price: z.number().int().nonnegative(),
  /** When the order was filled. */
  at: z.string()
})

export const tradingPostTradesSchema = z.object({
  purchases: z.array(tradingPostTradeSchema),
  sales: z.array(tradingPostTradeSchema)
})

/** A crafting recipe whose output the session gained while its ingredients went down. */
export const sessionCraftSchema = z.object({
  recipeId: z.number().int(),
  outputItemId: z.number().int(),
  /** Units of output per craft. */
  outputCount: z.number().int().positive(),
  /** Item ingredients per craft. */
  ingredients: z.array(z.object({ itemId: z.number().int(), count: z.number().int().positive() })).min(1),
  /** Most crafts the item changes explained when they were detected. */
  count: z.number().int().positive()
})

export type CoinHoldings = z.infer<typeof coinHoldingsSchema>
export type TradingPostTrade = z.infer<typeof tradingPostTradeSchema>
export type TradingPostTrades = z.infer<typeof tradingPostTradesSchema>
export type SessionCraft = z.infer<typeof sessionCraftSchema>

/** Coin and items the Trading Post holds for the account. */
export interface TradingPostHoldings {
  deliveryCoins: number
  buyOrderCoins: number
  delivery: Record<string, number>
  listings: Record<string, number>
}

export function totalCoin(holdings: Readonly<CoinHoldings>): number {
  return holdings.wallet + holdings.delivery + holdings.buyOrders
}

export function tradeTotal(trade: Readonly<TradingPostTrade>): number {
  return trade.price * trade.quantity
}

/** Trades filled after `from` and at or before `to` (ISO timestamps). */
export function tradesWithin(
  trades: readonly TradingPostTrade[],
  from: string | null,
  to: string | null
): TradingPostTrade[] {
  const fromMs = from === null ? -Infinity : Date.parse(from)
  const toMs = to === null ? Infinity : Date.parse(to)
  return trades.filter((trade) => {
    const at = Date.parse(trade.at)
    return at > fromMs && at <= toMs
  })
}

/** Units per item ID over the given trades. */
export function tradedUnits(trades: readonly TradingPostTrade[]): Map<number, number> {
  const units = new Map<number, number>()
  for (const trade of trades) units.set(trade.itemId, (units.get(trade.itemId) ?? 0) + trade.quantity)
  return units
}

/** How many times `craft` fits `deltas`: limited by its detected count, the output gained and ingredients used up. */
export function craftsExplained(craft: Readonly<SessionCraft>, deltas: ReadonlyMap<number, number>): number {
  const byOutput = Math.floor(Math.max(deltas.get(craft.outputItemId) ?? 0, 0) / craft.outputCount)
  const byIngredients = craft.ingredients.map((ingredient) =>
    Math.floor(Math.max(-(deltas.get(ingredient.itemId) ?? 0), 0) / ingredient.count)
  )
  return Math.min(craft.count, byOutput, ...byIngredients)
}

/** Takes crafted outputs and the ingredients they used out of `deltas`, in order; returns the new deltas and counts. */
export function applyCrafts(
  deltas: ReadonlyMap<number, number>,
  crafts: readonly SessionCraft[]
): { deltas: Map<number, number>; counts: number[] } {
  const remaining = new Map(deltas)
  const counts = crafts.map((craft) => {
    const count = craftsExplained(craft, remaining)
    if (count === 0) return 0
    remaining.set(craft.outputItemId, (remaining.get(craft.outputItemId) ?? 0) - count * craft.outputCount)
    for (const ingredient of craft.ingredients) {
      remaining.set(ingredient.itemId, (remaining.get(ingredient.itemId) ?? 0) + count * ingredient.count)
    }
    return count
  })
  return { deltas: remaining, counts }
}
