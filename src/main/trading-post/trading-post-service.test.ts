import { describe, expect, it, vi } from 'vitest'
import { Gw2ApiError, TRANSACTION_PAGE_SIZE } from '@main/gw2/gw2-client.ts'
import type { TransactionSide, TransactionState } from '@main/gw2/gw2-client.ts'
import type { Transaction } from '@main/gw2/gw2-schemas.ts'
import { createTradingPostService } from '@main/trading-post/trading-post-service.ts'
import { VALID_API_KEY } from '@main/test-fixtures.ts'

const ACCOUNT_ID = 'account-1'

function transaction(itemId: number, price: number, quantity: number, purchased?: string): Transaction {
  return { id: itemId, item_id: itemId, price, quantity, created: '2026-12-18T09:00:00Z', ...(purchased ? { purchased } : {}) }
}

type Pages = Partial<Record<`${TransactionState}/${TransactionSide}`, Transaction[][]>>

function createService(pages: Pages, delivery = { coins: 0, items: [] as { id: number; count: number }[] }) {
  const getTransactions = vi.fn(async (_apiKey: string, state: TransactionState, side: TransactionSide, page: number) => {
    const result = pages[`${state}/${side}`]?.[page]
    if (result === undefined) {
      if (page === 0) return []
      throw new Gw2ApiError('page out of range', 400)
    }
    return result
  })
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  const service = createTradingPostService({ gw2Client: { getDelivery: vi.fn(async () => delivery), getTransactions }, getApiKey })
  return { service, getTransactions }
}

describe('createTradingPostService', () => {
  it('test_getHoldings_ordersAndDelivery_sumsCoinsAndItems', async () => {
    const { service } = createService(
      {
        'current/buys': [[transaction(1, 100, 3), transaction(2, 5, 10)]],
        'current/sells': [[transaction(7, 900, 2), transaction(7, 950, 1)]]
      },
      { coins: 1_234, items: [{ id: 3, count: 4 }] }
    )

    await expect(service.getHoldings(ACCOUNT_ID)).resolves.toEqual({
      deliveryCoins: 1_234,
      buyOrderCoins: 350,
      delivery: { '3': 4 },
      listings: { '7': 3 }
    })
  })

  it('test_getHoldings_fullPageThenOutOfRange_stopsWithoutError', async () => {
    const fullPage = Array.from({ length: TRANSACTION_PAGE_SIZE }, () => transaction(1, 1, 1))
    const { service, getTransactions } = createService({ 'current/buys': [fullPage] })

    await expect(service.getHoldings(ACCOUNT_ID)).resolves.toMatchObject({ buyOrderCoins: TRANSACTION_PAGE_SIZE })
    expect(getTransactions).toHaveBeenCalledWith(VALID_API_KEY, 'current', 'buys', 1)
  })

  it('test_getTrades_history_keepsOnlyTradesWithinTheSession', async () => {
    const { service } = createService({
      'history/buys': [
        [
          transaction(1, 10, 1, '2026-12-18T12:30:00Z'),
          transaction(2, 20, 2, '2026-12-18T11:00:00Z'),
          transaction(3, 30, 1, '2026-12-18T09:59:00Z')
        ]
      ],
      'history/sells': [[transaction(4, 40, 1, '2026-12-18T10:30:00Z')]]
    })

    await expect(service.getTrades(ACCOUNT_ID, '2026-12-18T10:00:00Z', '2026-12-18T12:00:00Z')).resolves.toEqual({
      purchases: [{ itemId: 2, quantity: 2, price: 20, at: '2026-12-18T11:00:00Z' }],
      sales: [{ itemId: 4, quantity: 1, price: 40, at: '2026-12-18T10:30:00Z' }]
    })
  })

  it('test_getTrades_firstPageFails_throws', async () => {
    const { service, getTransactions } = createService({})
    getTransactions.mockRejectedValue(new Gw2ApiError('Invalid access token', 403))

    await expect(service.getTrades(ACCOUNT_ID, '2026-12-18T10:00:00Z', '2026-12-18T12:00:00Z')).rejects.toThrow(
      'Invalid access token'
    )
  })
})
