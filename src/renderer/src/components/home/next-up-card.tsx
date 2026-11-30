import { StepAction } from '@renderer/components/goal/step-actions.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { NextStep } from '@shared/legendary/derived/next-steps.ts'

interface NextUpCardProps {
  next: NextStep
  isFeatured: boolean
  onToggle: (stepId: string, isDone: boolean) => void
}

export function NextUpCard({ next, isFeatured, onToggle }: Readonly<NextUpCardProps>) {
  const { navigate } = useNavigation()
  const { set, step, progress, phaseNumber, stepNumber } = next
  const hasCount = progress.current !== null && progress.target !== null && progress.target > 0

  return (
    <div className={isFeatured ? 'card card--accent next-up-card' : 'card next-up-card'}>
      <div className="next-up-meta">
        <span>
          {set.title} · Phase {phaseNumber}
        </span>
        <span>Step {stepNumber}</span>
      </div>
      <button type="button" className="next-up-title" onClick={() => navigate({ name: 'goal', setId: set.id })}>
        {step.label}
      </button>
      {hasCount ? (
        <div className="next-up-progress">
          <ProgressBar
            value={progress.current ?? 0}
            max={progress.target ?? 1}
            isOnAccent={isFeatured}
            label={`${step.label} progress`}
          />
          <span className="small">
            {progress.current?.toLocaleString()} / {progress.target?.toLocaleString()}
          </span>
        </div>
      ) : (
        <div className="next-up-progress">
          <span className="muted small">{progress.isManual ? 'Manual · not in API' : 'Tracked by the API'}</span>
          <StepAction step={step} progress={progress} onToggle={onToggle} />
        </div>
      )}
    </div>
  )
}
