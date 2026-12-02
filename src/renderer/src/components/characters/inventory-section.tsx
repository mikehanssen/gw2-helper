import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import type { CharacterBag } from '@shared/characters.ts'

function BagSection({ bag }: Readonly<{ bag: CharacterBag }>) {
  const used = bag.slots.filter((slot) => slot !== null).length
  const headingId = `character-bag-${bag.index}`
  return (
    <section aria-labelledby={headingId} className="character-bag">
      <div className="section-head">
        <h3 id={headingId} className="section-label">
          {bag.bag?.name ?? 'Empty bag slot'}
        </h3>
        {bag.bag && (
          <span className="faint small">
            {used} / {bag.slots.length} slots used
          </span>
        )}
      </div>
      {bag.slots.length > 0 && (
        <ul className="item-icon-grid">
          {bag.slots.map((slot, index) =>
            slot ? (
              <ItemTile key={index} variant="icon" item={slot} count={slot.count} />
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
  if (bags.length === 0) {
    return <p className="muted">No bags to show. Inventory needs an API key with the “inventories” permission.</p>
  }
  return (
    <div className="character-section">
      {bags.map((bag) => (
        <BagSection key={bag.index} bag={bag} />
      ))}
    </div>
  )
}
