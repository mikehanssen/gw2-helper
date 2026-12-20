import { useState } from 'react'
import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CraftingItem } from '@renderer/components/crafting/crafting-item.tsx'
import { Coins } from '@renderer/components/ui/coins.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { withFlag, withShoppingChecked, withShoppingOrder } from '@shared/crafting/calculator-state.ts'
import { sortShoppingRows } from '@shared/crafting/derived.ts'
import type { CraftingExportSection } from '@shared/crafting/export.ts'
import type { CraftingResult, ShoppingOrder } from '@shared/crafting/types.ts'
import type { ItemLocation } from '@shared/inventory.ts'

const ORDER_OPTIONS: readonly { value: ShoppingOrder; label: string }[] = [
  { value: 'total', label: 'Total price' },
  { value: 'each', label: 'Price each' },
  { value: 'count', label: 'Amount' },
  { value: 'name', label: 'Name' }
]

const LOCATION_LABELS: Readonly<Record<ItemLocation['kind'], string>> = {
  materials: 'Material Storage',
  bank: 'Bank',
  shared: 'Shared inventory',
  character: 'Character',
  equipped: 'Equipped'
}

function ExportButton({ section }: Readonly<{ section: CraftingExportSection }>) {
  const { result, accountId } = useCraftingCalculator()
  const [message, setMessage] = useState<string | null>(null)
  const onClick = async () => {
    try {
      const path = unwrap(await window.gwHelper.crafting.exportCsv({ accountId, section }))
      setMessage(path ? `Saved to ${path}` : null)
    } catch (caught) {
      setMessage(toErrorMessage(caught))
    }
  }
  return (
    <>
      <button type="button" className="btn btn--small" disabled={!result} onClick={() => void onClick()}>
        Export to CSV
      </button>
      {message && <span className="faint small" aria-live="polite">{message}</span>}
    </>
  )
}

function locationText(location: Readonly<ItemLocation>): string {
  const label = LOCATION_LABELS[location.kind]
  return `${location.character ?? label}: ${location.count.toLocaleString()}`
}

export function UsedOwnedMaterials({ result }: Readonly<{ result: CraftingResult }>) {
  const { state, update, recalculate, itemRef } = useCraftingCalculator()
  if (result.usedOwned.length === 0) {
    return <p className="muted">None of your own materials are used. Turn on “Use own materials” to count them.</p>
  }
  return (
    <>
      <div className="crafting-link-row">
        <label className="crafting-check">
          <input
            type="checkbox"
            checked={state.autoRefresh}
            onChange={(event) => update((current) => withFlag(current, 'autoRefresh', event.target.checked))}
          />
          Update every minute
        </label>
        <button type="button" className="btn btn--small" onClick={() => recalculate(true)}>
          Refresh owned items
        </button>
        <ExportButton section="usedOwned" />
      </div>
      <ul className="crafting-rows">
        {result.usedOwned.map((row) => {
          const owned = result.owned[row.itemId]
          return (
            <li key={row.itemId} className="crafting-row">
              <CraftingItem item={itemRef(row.itemId)} count={row.count} />
              <span className="crafting-row-detail">
                <strong>{(owned?.total ?? 0).toLocaleString()} total owned</strong>
                <span className="faint small">{owned?.locations.map(locationText).join(' · ')}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function ShoppingList({ result }: Readonly<{ result: CraftingResult }>) {
  const { state, update, itemRef } = useCraftingCalculator()
  const rows = sortShoppingRows(result.shopping, state.shoppingOrder, (itemId) => itemRef(itemId).name)
  if (rows.length === 0) return <p className="muted">Nothing left to buy.</p>
  return (
    <>
      <div className="crafting-link-row">
        <label className="crafting-check">
          Order by
          <select
            className="crafting-select"
            value={state.shoppingOrder}
            onChange={(event) => update((current) => withShoppingOrder(current, event.target.value as ShoppingOrder))}
          >
            {ORDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <ExportButton section="shopping" />
      </div>
      <ul className="crafting-rows">
        {rows.map((row) => {
          const isChecked = state.checkedShopping.includes(row.itemId)
          return (
            <li key={row.itemId} className="crafting-row" data-checked={isChecked || undefined}>
              <input
                type="checkbox"
                aria-label={`Bought ${itemRef(row.itemId).name}`}
                checked={isChecked}
                onChange={(event) => update((current) => withShoppingChecked(current, row.itemId, event.target.checked))}
              />
              <CraftingItem item={itemRef(row.itemId)} count={row.count} />
              <span className="crafting-row-price">
                {row.priceEach === null ? (
                  <span className="faint small">Not on the Trading Post</span>
                ) : (
                  <>
                    <span className="faint small">
                      <Coins copper={row.priceEach} /> each
                    </span>
                    <Coins copper={row.total ?? 0} />
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
