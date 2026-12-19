import { itemDelta } from '@shared/item-session.ts'
import type { ItemChange } from '@shared/item-session.ts'

function formatDelta(change: Readonly<ItemChange>): string {
  const delta = itemDelta(change)
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}`
}

/** Items gained (green) and lost (red) during a session. */
export function ItemChangeList({ changes, emptyLabel }: Readonly<{ changes: readonly ItemChange[]; emptyLabel: string }>) {
  if (changes.length === 0) return <p className="muted small">{emptyLabel}</p>
  return (
    <ul className="wallet-change-list">
      {changes.map((change) => (
        <li key={change.itemId} className="wallet-change">
          {change.icon ? (
            <img src={change.icon} alt="" width={24} height={24} loading="lazy" className="currency-icon" />
          ) : (
            <span className="currency-icon session-item-placeholder" aria-hidden="true" />
          )}
          <span className="wallet-change-name" title={change.name}>
            {change.name}
          </span>
          <span className="faint small wallet-change-total" title="Count at start → end">
            {change.before.toLocaleString()} → {change.after.toLocaleString()}
          </span>
          <span
            className={itemDelta(change) > 0 ? 'wallet-change-delta wallet-change-delta--gain' : 'wallet-change-delta wallet-change-delta--loss'}
          >
            {formatDelta(change)}
          </span>
        </li>
      ))}
    </ul>
  )
}
