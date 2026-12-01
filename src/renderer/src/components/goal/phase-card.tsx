import { useState } from 'react'
import { ChevronDown, RefreshCw } from 'lucide-react'
import { CollectionChipGrid } from '@renderer/components/goal/collection-chip-grid.tsx'
import { StepRow } from '@renderer/components/goal/step-row.tsx'
import type { PhaseProgress } from '@shared/legendary/derived/goal-progress.ts'
import { evaluateSubSteps } from '@shared/legendary/evaluate.ts'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'

interface PhaseCardProps {
  phase: PhaseProgress
  isInitiallyOpen: boolean
  snapshot: ProgressSnapshot | null
  isCollectionSynced: boolean
  onToggle: (stepId: string, isDone: boolean) => void
  onRetry: () => void
}

export function PhaseCard({ phase, isInitiallyOpen, snapshot, isCollectionSynced, onToggle, onRetry }: Readonly<PhaseCardProps>) {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen)
  const bodyId = `phase-${phase.phase.id}`
  const hasCollections = phase.phase.steps.some((step) => step.subSteps)

  return (
    <div className="card phase-card">
      <button
        type="button"
        className="phase-card-header"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className="phase-card-title">
          {phase.number} · {phase.phase.title}
        </span>
        <span className={phase.isComplete ? 'phase-card-count phase-card-count--done' : 'phase-card-count'}>
          {phase.done} / {phase.total}
        </span>
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className="phase-card-chevron" />
      </button>
      {isOpen && (
        <div id={bodyId}>
          {hasCollections && !isCollectionSynced && (
            <div className="phase-sync-line">
              Not synced yet ·{' '}
              <button type="button" className="link-button" onClick={onRetry}>
                <RefreshCw size={12} strokeWidth={2} aria-hidden="true" /> Retry
              </button>
            </div>
          )}
          {phase.phase.steps.map((step, index) => {
            const progress = phase.results[index]
            if (!progress) return null
            return (
              <div key={step.id}>
                <StepRow step={step} progress={progress} onToggle={onToggle} />
                {step.subSteps && (
                  <div className="phase-collection">
                    <CollectionChipGrid
                      id={step.id}
                      stepId={step.id}
                      subSteps={step.subSteps}
                      completion={evaluateSubSteps(step, snapshot)}
                      isSynced={isCollectionSynced}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
