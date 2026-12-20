import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CostBreakdown } from '@renderer/components/crafting/cost-breakdown.tsx'
import { CraftingSteps } from '@renderer/components/crafting/crafting-steps.tsx'
import { ShoppingList, UsedOwnedMaterials } from '@renderer/components/crafting/material-lists.tsx'
import { OptionsBar } from '@renderer/components/crafting/options-bar.tsx'
import { RecipeTree } from '@renderer/components/crafting/recipe-tree.tsx'
import { RequiredDisciplines, RequiredRecipes } from '@renderer/components/crafting/requirements.tsx'
import { TargetList } from '@renderer/components/crafting/target-list.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import type { CraftingResult } from '@shared/crafting/types.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'

const AUTO_REFRESH_MS = 60_000
const SKELETON_SECTIONS = 3
const SKELETON_HEIGHT = 120

interface SectionDefinition {
  id: string
  title: string
  render: (result: CraftingResult) => ReactNode
}

const SECTIONS: readonly SectionDefinition[] = [
  { id: 'cost', title: 'Cost breakdown', render: (result) => <CostBreakdown result={result} /> },
  { id: 'tree', title: 'Recipe tree', render: (result) => <RecipeTree trees={result.trees} /> },
  { id: 'owned', title: 'Used owned materials', render: (result) => <UsedOwnedMaterials result={result} /> },
  { id: 'shopping', title: 'Shopping list', render: (result) => <ShoppingList result={result} /> },
  { id: 'disciplines', title: 'Required disciplines', render: (result) => <RequiredDisciplines result={result} /> },
  { id: 'recipes', title: 'Required recipes', render: (result) => <RequiredRecipes result={result} /> },
  { id: 'steps', title: 'Crafting steps', render: (result) => <CraftingSteps result={result} /> }
]

function sectionElementId(id: string): string {
  return `crafting-section-${id}`
}

function SectionNav() {
  return (
    <nav className="crafting-section-nav" aria-label="Calculator sections">
      <button type="button" onClick={() => document.getElementById('crafting-options')?.scrollIntoView({ behavior: 'smooth' })}>
        Options
      </button>
      {SECTIONS.map((section) => (
        <button
          key={section.id}
          type="button"
          onClick={() => document.getElementById(sectionElementId(section.id))?.scrollIntoView({ behavior: 'smooth' })}
        >
          {section.title}
        </button>
      ))}
    </nav>
  )
}

function RandomOutputWarning({ result }: Readonly<{ result: CraftingResult }>) {
  const { itemRef } = useCraftingCalculator()
  if (result.randomOutputItemIds.length === 0) return null
  return (
    <div className="crafting-warning" role="note">
      <strong>The output of some crafted items is random, so their amounts are averages.</strong>
      <span>{result.randomOutputItemIds.map((id) => itemRef(id).name).join(', ')}</span>
    </div>
  )
}

/** Things the gold total can't cover: currencies the wallet is short of and items with no price or recipe. */
function ShortfallWarning({ result }: Readonly<{ result: CraftingResult }>) {
  const { itemRef, currencyRef } = useCraftingCalculator()
  const shortCurrencies = result.currencyRequirements.filter(
    (row) => row.missing > 0 && row.currencyId !== COIN_CURRENCY_ID
  )
  const unpriced = result.shopping.filter((row) => row.priceEach === null)
  if (shortCurrencies.length === 0 && unpriced.length === 0) return null
  return (
    <div className="crafting-warning" role="note">
      {shortCurrencies.length > 0 && (
        <>
          <strong>Your wallet is short of some currencies.</strong>
          <span>
            {shortCurrencies
              .map((row) => `${row.missing.toLocaleString()} ${currencyRef(row.currencyId).name}`)
              .join(', ')}
          </span>
        </>
      )}
      {unpriced.length > 0 && (
        <>
          <strong>Some items can't be bought, so the cost leaves them out.</strong>
          <span>{unpriced.map((row) => `${row.count.toLocaleString()} ${itemRef(row.itemId).name}`).join(', ')}</span>
        </>
      )}
    </div>
  )
}

/** Recalculates when the inputs changed while the page was closed, and every minute when auto-refresh is on. */
function useCalculationSync(): void {
  const { state, isStateLoaded, isResultCurrent, isCalculating, recalculate } = useCraftingCalculator()
  const hasTargets = state.targets.length > 0
  const needsCalculation = isStateLoaded && hasTargets && !isResultCurrent && !isCalculating

  useEffect(() => {
    if (needsCalculation) recalculate(false)
  }, [needsCalculation, recalculate])

  useEffect(() => {
    if (!state.autoRefresh || !hasTargets) return
    const timer = setInterval(() => recalculate(true), AUTO_REFRESH_MS)
    return () => clearInterval(timer)
  }, [state.autoRefresh, hasTargets, recalculate])
}

export function CraftingCalculatorPage() {
  const { state, isStateLoaded, result, isCalculating, error, recalculate } = useCraftingCalculator()
  const now = useNow()
  useCalculationSync()
  const hasTargets = state.targets.length > 0
  const visibleResult = hasTargets ? result : null

  return (
    <div className="page crafting-page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Crafting calculator</h1>
          <p className="muted" aria-live="polite">
            {visibleResult
              ? `Recipe tree, costs and shopping list · updated ${relativeTime(new Date(visibleResult.calculatedAt), now)}`
              : 'Pick items to see their recipe tree, cost and shopping list.'}
          </p>
        </div>
        {hasTargets && <RefreshButton isLoading={isCalculating} onClick={() => recalculate(true)} />}
      </header>

      <SectionNav />

      <div id="crafting-options" className="crafting-setup">
        <OptionsBar />
        {isStateLoaded ? <TargetList /> : <Skeleton count={1} height={52} />}
      </div>

      <LoadError subject="the crafting calculation" error={error} hasData={visibleResult !== null} />

      {hasTargets && !visibleResult && isCalculating && <Skeleton count={SKELETON_SECTIONS} height={SKELETON_HEIGHT} />}

      {visibleResult && (
        <div className="crafting-results" aria-busy={isCalculating}>
          <ShortfallWarning result={visibleResult} />
          <RandomOutputWarning result={visibleResult} />
          {SECTIONS.map((section) => (
            <section key={section.id} id={sectionElementId(section.id)} className="card card--padded crafting-section">
              <h2 className="section-label">{section.title}</h2>
              {section.render(visibleResult)}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
