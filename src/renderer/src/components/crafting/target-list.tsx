import { X } from 'lucide-react'
import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { ItemSearchField } from '@renderer/components/crafting/item-search-field.tsx'
import { ItemIcon } from '@renderer/components/wallet/item-icon.tsx'
import type { ItemRef } from '@shared/characters.ts'
import { withTarget, withTargetAmount, withTargetItem, withoutTarget } from '@shared/crafting/calculator-state.ts'
import { MAX_CALCULATOR_AMOUNT, MAX_CALCULATOR_ITEMS } from '@shared/crafting/types.ts'
import type { CalculatorTarget } from '@shared/crafting/types.ts'

function TargetRow({ target }: Readonly<{ target: CalculatorTarget }>) {
  const { update, itemRef, rememberItem, result } = useCraftingCalculator()
  const item = itemRef(target.itemId)
  const subtracted = result?.subtractedTargets[target.itemId] ?? 0
  const swap = (picked: ItemRef) => {
    rememberItem(picked)
    update((current) => withTargetItem(current, target.itemId, picked.itemId))
  }

  return (
    <li className="crafting-target" data-rarity={item.rarity ? item.rarity.toLowerCase() : undefined}>
      <label className="crafting-target-amount">
        <span className="visually-hidden">Amount of {item.name}</span>
        <input
          type="number"
          className="field-input"
          min={1}
          max={MAX_CALCULATOR_AMOUNT}
          value={target.amount}
          onChange={(event) => {
            const amount = Number(event.target.value)
            if (Number.isFinite(amount) && amount > 0) update((current) => withTargetAmount(current, target.itemId, amount))
          }}
        />
      </label>
      <ItemIcon icon={item.icon} />
      <ItemSearchField label={`Replace ${item.name}`} placeholder={item.name} onPick={swap} />
      {subtracted > 0 && <span className="faint small">−{subtracted.toLocaleString()} owned</span>}
      <button
        type="button"
        className="icon-button"
        aria-label={`Remove ${item.name}`}
        onClick={() => update((current) => withoutTarget(current, target.itemId))}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </li>
  )
}

export function TargetList() {
  const { state, update, rememberItem } = useCraftingCalculator()
  const add = (picked: ItemRef) => {
    rememberItem(picked)
    update((current) => withTarget(current, picked.itemId))
  }
  const isFull = state.targets.length >= MAX_CALCULATOR_ITEMS

  return (
    <section className="crafting-targets" aria-label="Items to craft">
      <ul className="crafting-target-list">
        {state.targets.map((target) => (
          <TargetRow key={target.itemId} target={target} />
        ))}
      </ul>
      {isFull ? (
        <p className="faint small">You can calculate up to {MAX_CALCULATOR_ITEMS} items at once.</p>
      ) : (
        <ItemSearchField
          label="Add an item"
          placeholder={state.targets.length === 0 ? 'Search an item to craft, e.g. Legendary Rune' : 'Add another item…'}
          onPick={add}
        />
      )}
    </section>
  )
}
