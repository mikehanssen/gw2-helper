import { formatGold, formatSignedGold } from '@renderer/lib/format.ts'
import { itemDelta } from '@shared/item-session.ts'
import type { ItemChange } from '@shared/item-session.ts'
import type { ItemValue, ValueBasis } from '@shared/loot-value.ts'

const BASIS_LABELS: Readonly<Record<ValueBasis, string>> = {
  'trading-post': 'Trading Post',
  vendor: 'vendor',
  none: 'cannot be sold'
}

interface ItemChangeListProps {
  changes: readonly ItemChange[]
  emptyLabel: string
  /** Unit values per item ID; without them no value column is shown. */
  values?: ReadonlyMap<number, ItemValue>
}

function ItemValueCell({ change, value }: Readonly<{ change: ItemChange; value: ItemValue | undefined }>) {
  if (!value) return <span className="faint small session-item-value">—</span>
  const title = `${formatGold(value.unitValue)} each (${BASIS_LABELS[value.basis]})`
  return (
    <span className="faint small session-item-value" title={title}>
      {value.basis === 'none' ? 'no value' : formatSignedGold(value.unitValue * itemDelta(change))}
    </span>
  )
}

function formatDelta(change: Readonly<ItemChange>): string {
  const delta = itemDelta(change)
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}`
}

/** Items gained (green) and lost (red) during a session. */
export function ItemChangeList({ changes, emptyLabel, values }: Readonly<ItemChangeListProps>) {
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
          {values && <ItemValueCell change={change} value={values.get(change.itemId)} />}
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
