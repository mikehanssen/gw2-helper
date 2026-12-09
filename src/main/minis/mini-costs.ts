import { COPPER_PER_GOLD } from '@shared/legendary/tracker-types.ts'
import { cheapestCost } from '@shared/minis.ts'
import type { CostPart, MiniCost } from '@shared/minis.ts'
import type { ForgeRecipe, MiniAcquisitionData, VendorOffer } from '@main/minis/mini-acquisitions.ts'

/** Wiki currency names that are coin, in copper per unit. */
const COIN_CURRENCIES: Readonly<Record<string, number>> = { Coin: 1, Gold: COPPER_PER_GOLD }

/** Item ID → instant-buy price in copper, or null when tradable but nobody is selling. */
type TradingPostPrices = ReadonlyMap<number, number | null>

interface Inputs {
  itemIdsByName: ReadonlyMap<string, readonly number[]>
  prices: TradingPostPrices
}

interface Totals {
  copper: number
  other: readonly CostPart[]
}

const EMPTY: Totals = { copper: 0, other: [] }

/** Cheapest instant-buy price among the items sharing this name. */
function unitPrice(name: string, inputs: Readonly<Inputs>): number | null {
  const prices = (inputs.itemIdsByName.get(name) ?? []).flatMap((id) => {
    const price = inputs.prices.get(id)
    return price === undefined || price === null ? [] : [price]
  })
  return prices.length === 0 ? null : Math.min(...prices)
}

function addOther(other: readonly CostPart[], part: Readonly<CostPart>): CostPart[] {
  const existing = other.find((entry) => entry.name === part.name)
  if (!existing) return [...other, { ...part }]
  return other.map((entry) => (entry === existing ? { ...entry, amount: entry.amount + part.amount } : entry))
}

function addTotals(a: Readonly<Totals>, b: Readonly<Totals>, times = 1): Totals {
  return {
    copper: a.copper + b.copper * times,
    other: b.other.reduce((other, part) => addOther(other, { ...part, amount: part.amount * times }), a.other)
  }
}

/** Coin, then Trading Post price; anything else (karma, laurels, untradable items) stays a non-gold part. */
function priceCurrency(part: Readonly<CostPart>, inputs: Readonly<Inputs>): Totals {
  const coin = COIN_CURRENCIES[part.name]
  if (coin !== undefined) return { copper: part.amount * coin, other: [] }
  const price = unitPrice(part.name, inputs)
  return price === null ? { copper: 0, other: [{ ...part }] } : { copper: part.amount * price, other: [] }
}

function priceOffer(offer: Readonly<VendorOffer>, inputs: Readonly<Inputs>): Totals {
  return offer.costs.reduce((totals, part) => addTotals(totals, priceCurrency(part, inputs)), EMPTY)
}

function toMiniCost(method: MiniCost['method'], totals: Readonly<Totals>): MiniCost {
  return { method, copper: Math.round(totals.copper), other: [...totals.other] }
}

/**
 * One level deep: tradable ingredients at their Trading Post price, untradable ones at the cheapest vendor
 * offer for them (e.g. a base mini bought for karma), otherwise listed by name.
 */
function priceRecipe(
  recipe: Readonly<ForgeRecipe>,
  inputs: Readonly<Inputs>,
  offersByName: ReadonlyMap<string, readonly MiniCost[]>
): Totals {
  return recipe.ingredients.reduce((totals, ingredient) => {
    const priced = priceCurrency(ingredient, inputs)
    if (priced.other.length === 0) return addTotals(totals, priced)
    const offer = cheapestCost(offersByName.get(ingredient.name) ?? [])
    return offer === null ? addTotals(totals, priced) : addTotals(totals, offer, ingredient.amount)
  }, EMPTY)
}

function groupBy<T, K>(values: readonly T[], key: (value: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>()
  for (const value of values) groups.set(key(value), [...(groups.get(key(value)) ?? []), value])
  return groups
}

/** Several vendors often sell a mini for the same price; keep one of each. */
function distinct(costs: readonly MiniCost[]): MiniCost[] {
  const seen = new Set<string>()
  return costs.filter((cost) => {
    const key = JSON.stringify(cost)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** Item ID → every priced way to get that mini, vendor offers first. */
export function buildMiniCosts(data: Readonly<MiniAcquisitionData>, prices: TradingPostPrices): Map<number, MiniCost[]> {
  const inputs: Inputs = { itemIdsByName: data.itemIdsByName, prices }
  const vendorCosts = data.vendorOffers.map((offer) => ({ offer, cost: toMiniCost('vendor', priceOffer(offer, inputs)) }))
  const offersByName = new Map(
    [...groupBy(vendorCosts, (entry) => entry.offer.itemName)].map(([name, entries]) => [name, entries.map((e) => e.cost)])
  )
  const all = [
    ...vendorCosts.map(({ offer, cost }) => ({ itemId: offer.itemId, cost })),
    ...data.forgeRecipes.map((recipe) => ({
      itemId: recipe.itemId,
      cost: toMiniCost('forge', priceRecipe(recipe, inputs, offersByName))
    }))
  ]
  return new Map([...groupBy(all, (entry) => entry.itemId)].map(([id, entries]) => [id, distinct(entries.map((e) => e.cost))]))
}

/** Every item ID whose Trading Post price feeds into a cost. */
export function costPriceItemIds(data: Readonly<MiniAcquisitionData>): number[] {
  return [...new Set([...data.itemIdsByName.values()].flat())]
}
