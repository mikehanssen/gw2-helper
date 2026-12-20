import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { withOption } from '@shared/crafting/calculator-state.ts'
import type { CalculatorOptions } from '@shared/crafting/types.ts'

const PRICE_OPTIONS = [
  { value: 'buy', label: 'Buy order' },
  { value: 'sell', label: 'Instant buy' }
] as const
const YES_NO = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' }
] as const
const COOLDOWN_OPTIONS = [
  { value: 'craft', label: 'Craft' },
  { value: 'buy', label: 'Buy' }
] as const
const PROMOTION_OPTIONS = [
  { value: 'disallow', label: 'Disallow' },
  { value: 'allow', label: 'Allow' }
] as const

type YesNo = (typeof YES_NO)[number]['value']

function toYesNo(value: boolean): YesNo {
  return value ? 'yes' : 'no'
}

function OptionField({ label, hint, children }: Readonly<{ label: string; hint: string; children: React.ReactNode }>) {
  return (
    <div className="crafting-option" title={hint}>
      <span className="crafting-option-label">{label}</span>
      {children}
    </div>
  )
}

export function OptionsBar() {
  const { state, update } = useCraftingCalculator()
  const { options } = state
  const set = <K extends keyof CalculatorOptions>(key: K, value: CalculatorOptions[K]) =>
    update((current) => withOption(current, key, value))

  return (
    <section className="card card--padded crafting-options" aria-label="Calculator options">
      <OptionField label="Material price" hint="Buy order is cheaper but slower; instant buy takes the lowest listing.">
        <SegmentedControl
          label="Material price"
          size="small"
          options={PRICE_OPTIONS}
          value={options.priceSource}
          onChange={(value) => set('priceSource', value)}
        />
      </OptionField>
      <OptionField label="Use own materials" hint="Materials in your bank, material storage and bags count towards the recipe.">
        <SegmentedControl
          label="Use own materials"
          size="small"
          options={YES_NO}
          value={toYesNo(options.useOwnMaterials)}
          onChange={(value) => set('useOwnMaterials', value === 'yes')}
        />
      </OptionField>
      <OptionField
        label="Daily cooldowns"
        hint="Buy buys the tradable items made from daily-limited crafts (Deldrimor Steel, Spiritwood, …) instead."
      >
        <SegmentedControl
          label="Daily cooldowns"
          size="small"
          options={COOLDOWN_OPTIONS}
          value={options.dailyCooldowns}
          onChange={(value) => set('dailyCooldowns', value)}
        />
      </OptionField>
      <OptionField
        label="Mystic Forge promotions"
        hint="Allow lets the calculator promote Fragments, Shards, Cores, Lodestones and Essences in the Mystic Forge."
      >
        <SegmentedControl
          label="Mystic Forge promotions"
          size="small"
          options={PROMOTION_OPTIONS}
          value={options.mysticForgePromotions}
          onChange={(value) => set('mysticForgePromotions', value)}
        />
      </OptionField>
      <OptionField label="Reduce amount by owned items" hint="Copies of the target items you already own are subtracted first.">
        <SegmentedControl
          label="Reduce amount by owned items"
          size="small"
          options={YES_NO}
          value={toYesNo(options.reduceByOwned)}
          onChange={(value) => set('reduceByOwned', value === 'yes')}
        />
      </OptionField>
    </section>
  )
}
