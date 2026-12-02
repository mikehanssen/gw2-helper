import { useState } from 'react'
import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { ATTRIBUTE_KEYS, ATTRIBUTE_LABELS } from '@shared/character-attributes.ts'
import type { GearAttributes } from '@shared/character-attributes.ts'
import type { EquipmentTab, EquippedItem } from '@shared/characters.ts'

/** Paper-doll layout, in in-game order; any other slot (gathering tools, etc.) lands in "Other". */
const SLOT_GROUPS: readonly { label: string; slots: readonly string[] }[] = [
  { label: 'Armor', slots: ['Helm', 'Shoulders', 'Coat', 'Gloves', 'Leggings', 'Boots'] },
  { label: 'Weapons', slots: ['WeaponA1', 'WeaponA2', 'WeaponB1', 'WeaponB2'] },
  { label: 'Trinkets', slots: ['Backpack', 'Accessory1', 'Accessory2', 'Amulet', 'Ring1', 'Ring2'] },
  { label: 'Aquatic', slots: ['HelmAquatic', 'WeaponAquaticA', 'WeaponAquaticB'] }
]
const LAID_OUT_SLOTS: ReadonlySet<string> = new Set(SLOT_GROUPS.flatMap((group) => group.slots))
const PERCENT_DIGITS = 2

function itemTitle(item: Readonly<EquippedItem>): string {
  return [
    item.statsName ? `${item.statsName} ${item.name}` : item.name,
    item.skin && item.skin.name !== item.name ? `Skin: ${item.skin.name}` : null,
    ...item.upgrades.map((upgrade) => `Upgrade: ${upgrade.name}`),
    ...item.infusions.map((infusion) => `Infusion: ${infusion.name}`)
  ]
    .filter(Boolean)
    .join('\n')
}

function SlotRow({ slot, item }: Readonly<{ slot: string; item: EquippedItem | undefined }>) {
  if (!item) {
    return (
      <li className="equipment-slot">
        <span className="item-icon-slot--empty" aria-label={`${slot}: empty`} />
      </li>
    )
  }
  return (
    <li className="equipment-slot">
      <ul className="equipment-slot-main">
        <ItemTile
          variant="icon"
          item={{ name: item.name, icon: item.skin?.icon ?? item.icon, rarity: item.rarity }}
          title={itemTitle(item)}
        />
      </ul>
      <div className="equipment-slot-text">
        <span className="equipment-slot-name">{item.name}</span>
        {item.statsName && <span className="faint small">{item.statsName}</span>}
      </div>
      {item.upgrades.length + item.infusions.length > 0 && (
        <ul className="equipment-slot-upgrades" aria-label="Upgrades and infusions">
          {[...item.upgrades, ...item.infusions].map((upgrade, index) => (
            <ItemTile key={`${upgrade.itemId}-${index}`} variant="icon" item={upgrade} />
          ))}
        </ul>
      )}
    </li>
  )
}

function AttributePanel({ attributes }: Readonly<{ attributes: GearAttributes }>) {
  const derived: readonly [string, string][] = [
    ['Armor', attributes.armor.toLocaleString()],
    ['Health', attributes.health === null ? '—' : attributes.health.toLocaleString()],
    ['Critical chance', `${attributes.critChancePercent.toFixed(PERCENT_DIGITS)}%`],
    ['Critical damage', `${attributes.critDamagePercent.toFixed(PERCENT_DIGITS)}%`],
    ['Condition duration', `${attributes.conditionDurationPercent.toFixed(PERCENT_DIGITS)}%`],
    ['Boon duration', `${attributes.boonDurationPercent.toFixed(PERCENT_DIGITS)}%`]
  ]
  return (
    <section aria-labelledby="gear-attributes" className="card card--padded equipment-attributes">
      <h3 id="gear-attributes" className="section-label">
        Attributes
      </h3>
      <dl className="attribute-list">
        {ATTRIBUTE_KEYS.map((key) => (
          <div key={key}>
            <dt>{ATTRIBUTE_LABELS[key]}</dt>
            <dd>{attributes.attributes[key].toLocaleString()}</dd>
          </div>
        ))}
        {derived.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="faint small">
        Base stats plus gear, jewels and infusions. Traits, rune and sigil bonuses, food and boons are not included.
      </p>
    </section>
  )
}

export function EquipmentSection({ tabs }: Readonly<{ tabs: readonly EquipmentTab[] }>) {
  const [selectedTab, setSelectedTab] = useState(() => String((tabs.find((tab) => tab.isActive) ?? tabs[0])?.tab ?? ''))
  const tab = tabs.find((entry) => String(entry.tab) === selectedTab) ?? tabs[0]
  if (!tab) return <p className="muted">This character has no equipment.</p>

  const bySlot = new Map(tab.items.map((item) => [item.slot, item]))
  const otherItems = tab.items.filter((item) => !LAID_OUT_SLOTS.has(item.slot))

  return (
    <div className="character-section">
      {tabs.length > 1 && (
        <SegmentedControl
          label="Equipment template"
          size="small"
          value={String(tab.tab)}
          onChange={setSelectedTab}
          options={tabs.map((entry) => ({
            value: String(entry.tab),
            label: `${entry.name || `Tab ${entry.tab}`}${entry.isActive ? ' (active)' : ''}`
          }))}
        />
      )}
      <div className="equipment-layout">
        <div className="equipment-groups">
          {SLOT_GROUPS.map((group) => (
            <section key={group.label} aria-label={group.label} className="equipment-group">
              <h3 className="section-label">{group.label}</h3>
              <ul className="equipment-slots">
                {group.slots.map((slot) => (
                  <SlotRow key={slot} slot={slot} item={bySlot.get(slot)} />
                ))}
              </ul>
            </section>
          ))}
          {otherItems.length > 0 && (
            <section aria-label="Other" className="equipment-group">
              <h3 className="section-label">Other</h3>
              <ul className="equipment-slots">
                {otherItems.map((item) => (
                  <SlotRow key={`${item.slot}-${item.itemId}`} slot={item.slot} item={item} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <AttributePanel attributes={tab.attributes} />
      </div>
    </div>
  )
}
