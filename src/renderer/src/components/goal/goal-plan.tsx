import { NextStepHero } from '@renderer/components/goal/next-step-hero.tsx'
import { PhaseCard } from '@renderer/components/goal/phase-card.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { nextSteps } from '@shared/legendary/derived/next-steps.ts'
import type { LegendaryGoal } from '@shared/legendary/tracker-types.ts'

/** The roadmap column shared by armor, trinket and mount goals: next step plus every phase. */
export function GoalPlan({ goal }: Readonly<{ goal: LegendaryGoal }>) {
  const { snapshot, goals, isEndpointSynced, sync, setManual } = useSync()
  const { progress } = goals[goal.id]
  const [next] = nextSteps([{ goal, progress }], 1)
  const toggle = (stepId: string, isDone: boolean) => void setManual(stepId, isDone)

  return (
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
  )
}
