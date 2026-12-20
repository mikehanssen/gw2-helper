import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CraftingCurrency, CraftingItem } from '@renderer/components/crafting/crafting-item.tsx'
import { withStepChecked } from '@shared/crafting/calculator-state.ts'
import type { CraftingResult, CraftingStep } from '@shared/crafting/types.ts'

function stepSource(step: Readonly<CraftingStep>): string {
  if (step.recipe.source === 'merchant') return step.recipe.merchantName ?? 'Merchant'
  if (step.recipe.source === 'mystic-forge') return 'Mystic Forge'
  return `${step.recipe.disciplines.join(', ')} ${step.recipe.minRating}`
}

export function CraftingSteps({ result }: Readonly<{ result: CraftingResult }>) {
  const { state, update, itemRef, currencyRef } = useCraftingCalculator()
  if (result.steps.length === 0) return <p className="muted">Nothing to craft.</p>
  return (
    <ol className="crafting-steps">
      {result.steps.map((step, index) => {
        const isChecked = state.checkedSteps.includes(step.key)
        return (
          <li key={step.key} className="crafting-step" data-checked={isChecked || undefined}>
            <input
              type="checkbox"
              aria-label={`Step ${index + 1} done`}
              checked={isChecked}
              onChange={(event) => update((current) => withStepChecked(current, step.key, event.target.checked))}
            />
            <span className="crafting-step-number">{index + 1}</span>
            <div className="crafting-step-body">
              <div className="crafting-step-head">
                <span className="crafting-step-verb">{step.verb === 'buy' ? 'Buy' : 'Craft'}</span>
                <CraftingItem item={itemRef(step.itemId)} count={step.quantity} />
                <span className="faint small">{step.verb === 'buy' ? 'for' : 'out of'}</span>
              </div>
              <ul className="crafting-step-ingredients">
                {step.ingredients.map((ingredient) => (
                  <li key={`${ingredient.kind}:${ingredient.id}`}>
                    {ingredient.kind === 'currency' ? (
                      <CraftingCurrency currency={currencyRef(ingredient.id)} count={ingredient.count} />
                    ) : (
                      <CraftingItem item={itemRef(ingredient.id)} count={ingredient.count} />
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <span className="faint small crafting-step-source">{stepSource(step)}</span>
          </li>
        )
      })}
    </ol>
  )
}
