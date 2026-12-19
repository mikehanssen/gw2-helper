import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { formatGold } from '@renderer/lib/format.ts'
import type { ItemWorth } from '@renderer/lib/use-item-worth.ts'
import { VALUATION_MODE_OPTIONS } from '@renderer/wallet-session/valuation-mode.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import type { ValuationMode } from '@shared/loot-value.ts'

function totalLabel({ total, isLoading, error }: Readonly<ItemWorth>): string {
  if (total !== null) return formatGold(total)
  if (error) return 'Unavailable'
  return isLoading ? 'Loading…' : '—'
}

function noteText(hasError: boolean, mode: ValuationMode): string {
  if (hasError) return 'Trading Post prices couldn’t be loaded. Refresh to try again.'
  if (mode === 'vendor') return 'Items are valued at what a merchant pays.'
  return 'Trading Post values are after the 15% fees; account-bound items count at vendor value.'
}

/** Total worth of a set of items, with the valuation mode play sessions use (changing one changes both). */
export function ItemWorthSummary({ worth, label }: Readonly<{ worth: ItemWorth; label: string }>) {
  const { valuationMode, setValuationMode } = useWalletSession()
  return (
    <section className="item-worth-summary" aria-label={label}>
      <div className="item-worth-figure">
        <span className="faint small">{label}</span>
        <span className="item-worth-total" aria-live="polite">
          {totalLabel(worth)}
        </span>
      </div>
      <SegmentedControl
        label="Value items at"
        options={VALUATION_MODE_OPTIONS}
        value={valuationMode}
        onChange={setValuationMode}
        size="small"
      />
      <p className="faint small item-worth-note">
        {noteText(worth.error !== null, valuationMode)}
      </p>
    </section>
  )
}
