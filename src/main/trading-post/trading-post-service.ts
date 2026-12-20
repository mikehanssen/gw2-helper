import type { TradingPostHoldings, TradingPostTrade, TradingPostTrades } from '@shared/trading-post.ts'
import { Gw2ApiError, TRANSACTION_PAGE_SIZE } from '@main/gw2/gw2-client.ts'
import type { Gw2Client, TransactionSide, TransactionState } from '@main/gw2/gw2-client.ts'
import type { Transaction } from '@main/gw2/gw2-schemas.ts'

/** 2,000 orders or trades; anyone with more gets the newest only. */
const MAX_PAGES = 10

export interface TradingPostService {
  /** Coin and items the Trading Post holds: delivery box, open buy orders and sell listings. */
  getHoldings: (accountId: string) => Promise<TradingPostHoldings>
  /** Buys and sales filled after `from` and at or before `to` (ISO timestamps). */
  getTrades: (accountId: string, from: string, to: string) => Promise<TradingPostTrades>
}

interface TradingPostServiceDeps {
  gw2Client: Pick<Gw2Client, 'getDelivery' | 'getTransactions'>
  getApiKey: (accountId: string) => Promise<string>
}

/** Sums `count` per item ID into string-keyed counts. */
function toCounts(entries: readonly { itemId: number; count: number }[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { itemId, count } of entries) counts[String(itemId)] = (counts[String(itemId)] ?? 0) + count
  return counts
}

function toTrade(transaction: Readonly<Transaction>): TradingPostTrade {
  return {
    itemId: transaction.item_id,
    quantity: transaction.quantity,
    price: transaction.price,
    at: transaction.purchased ?? transaction.created
  }
}

export function createTradingPostService({ gw2Client, getApiKey }: Readonly<TradingPostServiceDeps>): TradingPostService {
  /**
   * Pages until one comes back short or `isDone` says the rest is older than needed. The API answers a page past the
   * end with an error, which ends the listing when there were exactly a page's worth.
   */
  async function readPages(
    apiKey: string,
    state: TransactionState,
    side: TransactionSide,
    isDone: (page: readonly Transaction[]) => boolean = () => false
  ): Promise<Transaction[]> {
    const all: Transaction[] = []
    for (let page = 0; page < MAX_PAGES; page++) {
      let entries: Transaction[]
      try {
        entries = await gw2Client.getTransactions(apiKey, state, side, page)
      } catch (error) {
        if (page > 0 && error instanceof Gw2ApiError && error.status !== null && error.status < 500) break
        throw error
      }
      all.push(...entries)
      if (entries.length < TRANSACTION_PAGE_SIZE || isDone(entries)) break
    }
    return all
  }

  async function filledSince(apiKey: string, side: TransactionSide, from: string, to: string): Promise<TradingPostTrade[]> {
    const fromMs = Date.parse(from)
    const toMs = Date.parse(to)
    const isOlder = (transaction: Readonly<Transaction>) => Date.parse(transaction.purchased ?? transaction.created) <= fromMs
    const transactions = await readPages(apiKey, 'history', side, (page) => page.some(isOlder))
    return transactions.map(toTrade).filter((trade) => {
      const at = Date.parse(trade.at)
      return at > fromMs && at <= toMs
    })
  }

  return {
    getHoldings: async (accountId) => {
      const apiKey = await getApiKey(accountId)
      const [delivery, buys, sells] = await Promise.all([
        gw2Client.getDelivery(apiKey),
        readPages(apiKey, 'current', 'buys'),
        readPages(apiKey, 'current', 'sells')
      ])
      return {
        deliveryCoins: delivery.coins,
        buyOrderCoins: buys.reduce((sum, order) => sum + order.price * order.quantity, 0),
        delivery: toCounts(delivery.items.map((item) => ({ itemId: item.id, count: item.count }))),
        listings: toCounts(sells.map((listing) => ({ itemId: listing.item_id, count: listing.quantity })))
      }
    },

    getTrades: async (accountId, from, to) => {
      const apiKey = await getApiKey(accountId)
      const [purchases, sales] = await Promise.all([
        filledSince(apiKey, 'buys', from, to),
        filledSince(apiKey, 'sells', from, to)
      ])
      return { purchases, sales }
    }
  }
}
