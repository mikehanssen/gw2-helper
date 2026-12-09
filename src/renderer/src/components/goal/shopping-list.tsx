import { useState } from 'react'
import { formatGold } from '@renderer/lib/format.ts'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { shoppingList } from '@shared/legendary/derived/shopping-list.ts'
import type { ShoppingRow } from '@shared/legendary/derived/shopping-list.ts'
import type { Allocation } from '@shared/legendary/eta/allocate.ts'
import { findEtaResource } from '@shared/legendary/eta/catalog.ts'
import type { GoalId, MaterialGroup } from '@shared/legendary/tracker-types.ts'

type View = 'missing' | 'all' | 'every-goal'

const VIEW_OPTIONS: readonly { value: View; label: string }[] = [
  { value: 'missing', label: 'Missing' },
  { value: 'all', label: 'All' },
  { value: 'every-goal', label: 'All goals' }
]

const GROUP_TITLES: Readonly<Record<MaterialGroup, string>> = {
  crafting: 'Crafting',
  'map-currency': 'Map currencies',
  wallet: 'Wallet',
  tier6: 'Tier 6 materials'
}

interface ShoppingListProps {
  goalId: GoalId
  /** Stock split between goals, used by the "All goals" view so nothing is counted twice. */
  allocation: Allocation
  /** This goal against the full owned stock. */
  goalAllocation: Allocation
  /** e.g. "4 pieces left"; omitted when the goal has no countable pieces. */
  remainingLabel?: string
  prices: Readonly<Record<string, number>>
}

/** Instant-buy (or fixed vendor) cost of the missing amount, or null when it can't be bought for gold. */
function tpCost(row: ShoppingRow, prices: ShoppingListProps['prices']): number | null {
  const gate = findEtaResource(row.materialId)?.gate
  if (gate?.kind === 'vendorGold') return gate.copperPerUnit * row.missing
  if (gate?.kind !== 'tradable') return null
  const price = prices[String(gate.itemId)]
  return price === undefined ? null : price * row.missing
}

export function ShoppingList({
  goalId,
  allocation,
  goalAllocation,
  remainingLabel,
  prices
}: Readonly<ShoppingListProps>) {
  const [view, setView] = useState<View>('missing')
  const [isPriced, setIsPriced] = useState(false)
  const isEveryGoal = view === 'every-goal'
  const groups = isEveryGoal
    ? shoppingList(allocation, 'all', 'missing')
    : shoppingList(goalAllocation, goalId, view === 'all' ? 'all' : 'missing')
  const missingRows = groups.flatMap((group) => group.rows).filter((row) => row.missing > 0)
  const total = missingRows.reduce((sum, row) => sum + (tpCost(row, prices) ?? 0), 0)

  return (
    <section className="card shopping-list" aria-labelledby="shopping-title">
      <div className="shopping-head">
        <div className="shopping-title-row">
          <h2 id="shopping-title">Shopping list</h2>
          {remainingLabel && <span className="muted small">{remainingLabel}</span>}
        </div>
        <SegmentedControl label="Show" options={VIEW_OPTIONS} value={view} onChange={setView} size="small" />
      </div>

      {groups.length === 0 && <p className="shopping-empty muted">Nothing missing. Every material is covered.</p>}

      {groups.map((group) => (
        <div key={group.group}>
          <div className="shopping-group-title">{GROUP_TITLES[group.group]}</div>
          {group.rows.map((row) => {
            const cost = isPriced && row.missing > 0 ? tpCost(row, prices) : null
            return (
              <div key={row.materialId} className="material-row">
                <div className="material-row-top">
                  <span className="material-row-name" title={row.source}>
                    {row.label}
                  </span>
                  <span>
                    {row.have.toLocaleString()}
                    <span className="faint"> / {row.need.toLocaleString()}</span>
                  </span>
                </div>
                <ProgressBar value={row.have} max={row.need} variant="gold" size={4} label={`${row.label}: ${row.have} of ${row.need}`} />
                {isPriced && row.missing > 0 && (
                  <span className="material-row-cost">{cost === null ? 'Not on TP' : formatGold(cost)}</span>
                )}
              </div>
            )
          })}
        </div>
      ))}

      <div className="shopping-foot">
        <p className="muted small">Counts include materials already inside crafted gifts.</p>
        <p className="muted small">
          {isEveryGoal
            ? 'Stock shared by several goals is split between them, priority goal first.'
            : 'Shows everything you own, even stock other goals also need.'}
        </p>
        {isPriced && <p className="shopping-total">Missing tradables: {formatGold(total)} at instant-buy prices</p>}
        <button type="button" className="btn btn--secondary shopping-price" onClick={() => setIsPriced((current) => !current)}>
          {isPriced ? 'Hide TP prices' : 'Price missing items on the TP'}
        </button>
      </div>
    </section>
  )
}
