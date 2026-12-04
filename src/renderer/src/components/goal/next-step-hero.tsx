import { StepAction } from '@renderer/components/goal/step-actions.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import type { NextStep } from '@shared/legendary/derived/next-steps.ts'

interface NextStepHeroProps {
  next: NextStep | null
  onToggle: (stepId: string, isDone: boolean) => void
}

export function NextStepHero({ next, onToggle }: Readonly<NextStepHeroProps>) {
  if (!next) {
    return (
      <div className="card card--accent hero">
        <div className="hero-eyebrow">All done</div>
        <div className="hero-title">Every step of this goal is complete.</div>
      </div>
    )
  }

  const { step, progress, stepNumber } = next
  const hasCount = progress.current !== null && progress.target !== null && progress.target > 0
  const source = progress.isManual ? 'Manual · not in API' : 'from API'

  return (
    <div className="card card--accent hero">
      <div className="hero-eyebrow">Do this next · Step {stepNumber}</div>
      <div className="hero-title">{step.label}</div>
      {hasCount ? (
        <div className="hero-progress">
          <ProgressBar
            value={progress.current ?? 0}
            max={progress.target ?? 1}
            size={8}
            isOnAccent
            label={`${step.label} progress`}
          />
          <span className="hero-count">
            {progress.current?.toLocaleString()} / {progress.target?.toLocaleString()} · {source}
          </span>
        </div>
      ) : (
        <span className="hero-count">{source}</span>
      )}
      {step.detail && <p className="hero-note">{step.detail}</p>}
      <div className="hero-actions">
        {step.wikiPath && (
          <WikiLink path={step.wikiPath} className="btn btn--primary">
            Open on wiki
          </WikiLink>
        )}
        <StepAction step={step} progress={progress} onToggle={onToggle} variant="hero" />
      </div>
    </div>
  )
}
