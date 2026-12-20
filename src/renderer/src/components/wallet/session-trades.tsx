import { ItemIcon } from '@renderer/components/wallet/item-icon.tsx'
import { formatClockTime, formatGold } from '@renderer/lib/format.ts'
import type { ItemLookup } from '@renderer/wallet-session/item-lookup.ts'
import { tradeTotal } from '@shared/trading-post.ts'
import type { SessionCraft, TradingPostTrade, TradingPostTrades } from '@shared/trading-post.ts'

interface SessionTradesProps {
  trades: TradingPostTrades | null
  crafts: readonly SessionCraft[]
  lookupItem: ItemLookup
}

function TradeList({ title, trades, lookupItem }: Readonly<{ title: string; trades: readonly TradingPostTrade[]; lookupItem: ItemLookup }>) {
  if (trades.length === 0) return null
  return (
    <section className="session-changes-group">
      <h4 className="faint small">{title}</h4>
      <ul className="wallet-change-list">
        {trades.map((trade, index) => {
          const item = lookupItem(trade.itemId)
          return (
            <li key={`${trade.itemId}-${trade.at}-${index}`} className="wallet-change">
              <ItemIcon icon={item.icon} />
              <span className="wallet-change-name" title={item.name}>
                {trade.quantity.toLocaleString()} × {item.name}
              </span>
              <span className="faint small wallet-change-total" title="Price each">
                {formatGold(trade.price)} each · {formatClockTime(new Date(trade.at))}
              </span>
              <span className="wallet-change-delta">{formatGold(tradeTotal(trade))}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function CraftList({ crafts, lookupItem }: Readonly<{ crafts: readonly SessionCraft[]; lookupItem: ItemLookup }>) {
  if (crafts.length === 0) return null
  return (
    <section className="session-changes-group">
      <h4 className="faint small">Crafted</h4>
      <ul className="wallet-change-list">
        {crafts.map((craft) => {
          const output = lookupItem(craft.outputItemId)
          const inputs = craft.ingredients
            .map((ingredient) => `${(ingredient.count * craft.count).toLocaleString()} × ${lookupItem(ingredient.itemId).name}`)
            .join(', ')
          return (
            <li key={craft.recipeId} className="wallet-change">
              <ItemIcon icon={output.icon} />
              <span className="wallet-change-name" title={`From ${inputs}`}>
                {(craft.outputCount * craft.count).toLocaleString()} × {output.name}
              </span>
              <span className="faint small wallet-change-total session-craft-inputs" title={inputs}>
                from {inputs}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Trading Post buys and sales filled during the session, and the crafts found in its item changes. */
export function SessionTrades({ trades, crafts, lookupItem }: Readonly<SessionTradesProps>) {
  const hasTrades = trades !== null && (trades.purchases.length > 0 || trades.sales.length > 0)
  if (!hasTrades && crafts.length === 0) return null
  return (
    <section className="session-changes-group">
      <h3 className="section-label">Trading Post & crafting</h3>
      {trades && <TradeList title="Bought" trades={trades.purchases} lookupItem={lookupItem} />}
      {trades && <TradeList title="Sold (before fees)" trades={trades.sales} lookupItem={lookupItem} />}
      <CraftList crafts={crafts} lookupItem={lookupItem} />
    </section>
  )
}
