import { EnvoyRaidBossesCard } from '@renderer/components/goal/envoy-raid-bosses-card.tsx'
import { NextStepHero } from '@renderer/components/goal/next-step-hero.tsx'
import { PhaseCard } from '@renderer/components/goal/phase-card.tsx'
import { PieceSlotGrid } from '@renderer/components/goal/piece-slot-grid.tsx'
import { ShoppingList } from '@renderer/components/goal/shopping-list.tsx'
import { TimeRemainingCard } from '@renderer/components/goal/time-remaining-card.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { nextSteps } from '@shared/legendary/derived/next-steps.ts'
import { pieceSlots } from '@shared/legendary/derived/piece-slots.ts'
import { findSet } from '@shared/legendary/sets/index.ts'
import { PIECES_PER_SET } from '@shared/legendary/tracker-types.ts'
import type { SetId, Weight } from '@shared/legendary/tracker-types.ts'

const WEIGHT_OPTIONS: readonly { value: Weight; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' }
]

export function GoalPage({ setId }: Readonly<{ setId: SetId }>) {
  const { snapshot, goals, allocation, prices, trackerState, isEndpointSynced, sync, setManual, setWeight } = useSync()
  const set = findSet(setId)
  const { progress } = goals[setId]
  const weight = trackerState.weights[setId]
  const slots = pieceSlots(set, weight, snapshot)
  const piecesLeft = PIECES_PER_SET - slots.filter((slot) => slot.status === 'in-armory').length
  const [next] = nextSteps([{ set, progress }], 1)
  const toggle = (stepId: string, isDone: boolean) => void setManual(stepId, isDone)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">{set.title} armor</h1>
          <p className="muted">{set.description}</p>
        </div>
        <SegmentedControl
          label="Weight"
          options={WEIGHT_OPTIONS}
          value={weight}
          onChange={(value) => void setWeight(setId, value)}
        />
      </header>

      <div className="formula" aria-label="Each piece is made from">
        <span>Each piece =</span>
        {set.pieceRecipe.map((part, index) => (
          <span key={part.id} className="formula-part">
            {index > 0 && <span aria-hidden="true">+</span>}
            <span className="chip">{part.label}</span>
          </span>
        ))}
      </div>

      <PieceSlotGrid slots={slots} />

      <div className="goal-columns">
        <section className="plan" aria-labelledby="plan-title">
          <div className="plan-head">
            <h2 id="plan-title" className="section-label">
              Plan
            </h2>
            <span className="muted small">
              {progress.done} / {progress.total} steps
            </span>
          </div>
          <NextStepHero next={next ?? null} onToggle={toggle} />
          {progress.phases.map((phase, index) => (
            <PhaseCard
              key={phase.phase.id}
              phase={phase}
              isInitiallyOpen={index === progress.currentPhaseIndex}
              snapshot={snapshot}
              isCollectionSynced={isEndpointSynced('achievements')}
              onToggle={toggle}
              onRetry={sync}
            />
          ))}
        </section>

        <aside className="goal-aside">
          <TimeRemainingCard setId={setId} />
          {setId === 'perfected-envoy' && <EnvoyRaidBossesCard />}
          <ShoppingList setId={setId} allocation={allocation} piecesLeft={piecesLeft} prices={prices} />
        </aside>
      </div>
    </div>
  )
}
