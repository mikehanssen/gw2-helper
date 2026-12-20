import { ItemIcon } from '@renderer/components/wallet/item-icon.tsx'
import { formatClockTime, formatGold, formatSignedGold } from '@renderer/lib/format.ts'
import type { ItemLookup } from '@renderer/wallet-session/item-lookup.ts'
import { toDeltaMap } from '@shared/item-session.ts'
import type { TimelinePoint } from '@shared/session-breakdown.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'
import { totalCoin } from '@shared/trading-post.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import type { WalletChange } from '@shared/wallet-session.ts'

interface SessionSnapshotsProps {
  checkpoints: readonly SessionCheckpoint[]
  points: readonly TimelinePoint[]
  /** Names for currencies that changed over the whole session. */
  currencies: readonly WalletChange[]
  lookupItem: ItemLookup
}

function formatCount(delta: number): string {
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}`
}

function deltaClass(delta: number): string {
  return delta > 0 ? 'wallet-change-delta wallet-change-delta--gain' : 'wallet-change-delta wallet-change-delta--loss'
}

function SnapshotDetails({
  checkpoint,
  currencies,
  lookupItem
}: Readonly<{ checkpoint: SessionCheckpoint; currencies: readonly WalletChange[]; lookupItem: ItemLookup }>) {
  const items = [...toDeltaMap(checkpoint.itemDeltas ?? {})].sort((a, b) => b[1] - a[1])
  const otherCurrencies = Object.entries(checkpoint.currencyDeltas).filter(([id]) => Number(id) !== COIN_CURRENCY_ID)
  const currencyName = (id: number) => currencies.find((change) => change.id === id)?.name ?? `Currency #${id}`

  return (
    <div className="session-snapshot-body">
      <p className="faint small">
        Wallet {formatGold(checkpoint.coin.wallet)} · delivery box {formatGold(checkpoint.coin.delivery)} · buy orders{' '}
        {formatGold(checkpoint.coin.buyOrders)}
      </p>
      {otherCurrencies.length > 0 && (
        <p className="faint small">
          {otherCurrencies.map(([id, delta]) => `${currencyName(Number(id))} ${formatCount(delta)}`).join(' · ')}
        </p>
      )}
      {checkpoint.itemDeltas === null ? (
        <p className="faint small">Items weren’t tracked.</p>
      ) : items.length === 0 ? (
        <p className="faint small">No item changes since the snapshot before.</p>
      ) : (
        <ul className="wallet-change-list">
          {items.map(([itemId, delta]) => {
            const item = lookupItem(itemId)
            return (
              <li key={itemId} className="wallet-change">
                <ItemIcon icon={item.icon} />
                <span className="wallet-change-name" title={item.name}>
                  {item.name}
                </span>
                <span className={deltaClass(delta)}>{formatCount(delta)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Every snapshot of the session with its coin, running totals and what changed since the one before. */
export function SessionSnapshots({ checkpoints, points, currencies, lookupItem }: Readonly<SessionSnapshotsProps>) {
  if (checkpoints.length === 0) return null
  return (
    <details className="session-snapshots">
      <summary className="section-label">Snapshots ({checkpoints.length})</summary>
      <ol className="session-snapshot-list">
        {checkpoints.map((checkpoint, index) => {
          const previous = checkpoints[index - 1]
          const coinChange = previous ? totalCoin(checkpoint.coin) - totalCoin(previous.coin) : 0
          const itemCount = Object.keys(checkpoint.itemDeltas ?? {}).length
          const point = points[index]
          return (
            <li key={checkpoint.at}>
              <details>
                <summary className="session-snapshot-row">
                  <span className="session-snapshot-time">
                    {index === 0 ? 'Start' : formatClockTime(new Date(checkpoint.at))}
                  </span>
                  <span title="Coin in wallet, delivery box and buy orders">{formatGold(totalCoin(checkpoint.coin))}</span>
                  <span className={coinChange === 0 ? 'faint' : deltaClass(coinChange)}>{formatSignedGold(coinChange)}</span>
                  <span className="faint small">
                    {point ? `earned ${formatSignedGold(point.earned)} · net ${formatSignedGold(point.net)}` : ''}
                  </span>
                  <span className="faint small">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                </summary>
                <SnapshotDetails checkpoint={checkpoint} currencies={currencies} lookupItem={lookupItem} />
              </details>
            </li>
          )
        })}
      </ol>
    </details>
  )
}
