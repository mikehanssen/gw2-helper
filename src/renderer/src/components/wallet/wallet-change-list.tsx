import { formatGold } from '@renderer/lib/format.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'
import { changeDelta } from '@shared/wallet-session.ts'
import type { WalletChange } from '@shared/wallet-session.ts'

function formatValue(currencyId: number, amount: number): string {
  return currencyId === COIN_CURRENCY_ID ? formatGold(amount) : amount.toLocaleString()
}

function formatDelta(change: Readonly<WalletChange>): string {
  const delta = changeDelta(change)
  return `${delta > 0 ? '+' : '−'}${formatValue(change.id, Math.abs(delta))}`
}

/** Currencies gained (green) and spent (red) during a session. */
export function WalletChangeList({ changes }: Readonly<{ changes: readonly WalletChange[] }>) {
  if (changes.length === 0) return <p className="muted small">No wallet changes.</p>
  return (
    <ul className="wallet-change-list">
      {changes.map((change) => (
        <li key={change.id} className="wallet-change">
          <img src={change.icon} alt="" width={24} height={24} loading="lazy" className="currency-icon" />
          <span className="wallet-change-name">{change.name}</span>
          <span className="faint small wallet-change-total" title="Balance at start → end">
            {formatValue(change.id, change.before)} → {formatValue(change.id, change.after)}
          </span>
          <span
            className={changeDelta(change) > 0 ? 'wallet-change-delta wallet-change-delta--gain' : 'wallet-change-delta wallet-change-delta--loss'}
          >
            {formatDelta(change)}
          </span>
        </li>
      ))}
    </ul>
  )
}
