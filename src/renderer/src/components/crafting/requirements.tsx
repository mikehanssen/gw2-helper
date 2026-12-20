import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CraftingItem } from '@renderer/components/crafting/crafting-item.tsx'
import { withFlag } from '@shared/crafting/calculator-state.ts'
import type { CraftingResult } from '@shared/crafting/types.ts'

function statusText(isMet: boolean | null, met: string, missing: string): string {
  if (isMet === null) return 'Unknown'
  return isMet ? met : missing
}

export function RequiredDisciplines({ result }: Readonly<{ result: CraftingResult }>) {
  if (result.requiredDisciplines.length === 0) return <p className="muted">No crafting discipline needed.</p>
  return (
    <ul className="crafting-rows">
      {result.requiredDisciplines.map((required) => (
        <li key={required.disciplines.join(',')} className="crafting-row" data-done={required.isMet || undefined}>
          <span className="crafting-row-main">{required.disciplines.join(', ')}</span>
          <span className="crafting-row-detail">
            <strong>{required.rating}</strong>
            <span className="faint small">
              {required.bestRating === null ? 'Your ratings are unknown' : `Your best: ${required.bestRating}`}
            </span>
          </span>
          <span className="crafting-status" data-done={required.isMet || undefined}>
            {statusText(required.isMet, 'Ready', 'Level up')}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function RequiredRecipes({ result }: Readonly<{ result: CraftingResult }>) {
  const { state, update, itemRef } = useCraftingCalculator()
  const visible = state.hideUnlockedRecipes
    ? result.requiredRecipes.filter((recipe) => recipe.isUnlocked !== true)
    : result.requiredRecipes
  return (
    <>
      <label className="crafting-check">
        <input
          type="checkbox"
          checked={state.hideUnlockedRecipes}
          onChange={(event) => update((current) => withFlag(current, 'hideUnlockedRecipes', event.target.checked))}
        />
        Hide unlocked recipes
      </label>
      {visible.length === 0 ? (
        <p className="muted">
          {result.requiredRecipes.length === 0 ? 'No recipe sheets needed.' : 'You have unlocked every recipe needed.'}
        </p>
      ) : (
        <ul className="crafting-rows">
          {visible.map((recipe) => (
            <li key={recipe.recipeId} className="crafting-row" data-done={recipe.isUnlocked || undefined}>
              <CraftingItem item={itemRef(recipe.itemId)} />
              <span className="crafting-row-detail">
                <span>{recipe.disciplines.join(', ')}</span>
                <span className="faint small">Rating {recipe.minRating}</span>
              </span>
              <span className="crafting-status" data-done={recipe.isUnlocked || undefined}>
                {statusText(recipe.isUnlocked, 'Unlocked', 'Missing')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
