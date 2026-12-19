import { useMemo } from 'react'
import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import { ItemWorthSummary } from '@renderer/components/ui/item-worth-summary.tsx'
import { formatWorthSuffix, useItemWorth } from '@renderer/lib/use-item-worth.ts'
import type { ItemWorth } from '@renderer/lib/use-item-worth.ts'
import type { BagSlotItem, CharacterBag } from '@shared/characters.ts'

function bagItems(bag: Readonly<CharacterBag>): BagSlotItem[] {
  return bag.slots.filter((slot) => slot !== null)
}

function BagSection({ bag, worth }: Readonly<{ bag: CharacterBag; worth: ItemWorth }>) {
  const items = bagItems(bag)
  const headingId = `character-bag-${bag.index}`
  return (
    <section aria-labelledby={headingId} className="character-bag">
      <div className="section-head">
        <h3 id={headingId} className="section-label">
          {bag.bag?.name ?? 'Empty bag slot'}
        </h3>
        {bag.bag && (
          <span className="faint small">
            {items.length} / {bag.slots.length} slots used
            {formatWorthSuffix(worth.totalOf(items))}
          </span>
        )}
      </div>
      {bag.slots.length > 0 && (
        <ul className="item-icon-grid">
          {bag.slots.map((slot, index) =>
            slot ? (
              <ItemTile
                key={index}
                variant="icon"
                item={slot}
                count={slot.count}
                worth={worth.worthOf(slot.itemId, slot.count)}
              />
            ) : (
              <li key={index} className="item-icon-slot--empty" aria-hidden="true" />
            )
          )}
        </ul>
      )}
    </section>
  )
}

export function InventorySection({ bags }: Readonly<{ bags: readonly CharacterBag[] }>) {
  const items = useMemo(() => bags.flatMap(bagItems), [bags])
  const worth = useItemWorth(items)
  if (bags.length === 0) {
    return <p className="muted">No bags to show. Inventory needs an API key with the “inventories” permission.</p>
  }
  return (
    <div className="character-section">
      <ItemWorthSummary worth={worth} label="Inventory worth" />
      {bags.map((bag) => (
        <BagSection key={bag.index} bag={bag} worth={worth} />
      ))}
    </div>
  )
}
