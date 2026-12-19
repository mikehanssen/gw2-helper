import { z } from 'zod'

/** Coin is stored in copper and shown as gold/silver/copper. */
export const COIN_CURRENCY_ID = 1
export const COPPER_PER_GOLD = 10_000

export const walletCurrencySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  /** In-game wallet sort order. */
  order: z.number().int(),
  amount: z.number().int().nonnegative()
})

export const walletOverviewSchema = z.object({
  fetchedAt: z.string(),
  currencies: z.array(walletCurrencySchema)
})

export type WalletCurrency = z.infer<typeof walletCurrencySchema>
export type WalletOverview = z.infer<typeof walletOverviewSchema>

export type WalletSort = 'game' | 'name' | 'amount'

export interface WalletFilter {
  query: string
  isOwnedOnly: boolean
  sort: WalletSort
}

const COMPARATORS: Readonly<Record<WalletSort, (a: WalletCurrency, b: WalletCurrency) => number>> = {
  game: (a, b) => a.order - b.order || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
  amount: (a, b) => b.amount - a.amount || a.order - b.order
}

/** Name/description search (case-insensitive), optional owned-only filter, then the chosen order. */
export function filterCurrencies(currencies: readonly WalletCurrency[], filter: Readonly<WalletFilter>): WalletCurrency[] {
  const needle = filter.query.trim().toLocaleLowerCase()
  return currencies
    .filter((currency) => !filter.isOwnedOnly || currency.amount > 0)
    .filter(
      (currency) =>
        needle === '' ||
        currency.name.toLocaleLowerCase().includes(needle) ||
        currency.description.toLocaleLowerCase().includes(needle)
    )
    .sort(COMPARATORS[filter.sort])
}
