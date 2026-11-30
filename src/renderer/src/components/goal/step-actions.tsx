import type { StepProgress } from '@shared/legendary/evaluate.ts'
import type { Step } from '@shared/legendary/tracker-types.ts'

interface StepActionProps {
  step: Step
  progress: StepProgress
  onToggle: (stepId: string, isDone: boolean) => void
  /** Larger buttons for the hero card. */
  variant?: 'row' | 'hero'
}

/** "Mark done" / "Undo" for manual steps and the skip action for skippable API steps. */
export function StepAction({ step, progress, onToggle, variant = 'row' }: Readonly<StepActionProps>) {
  const size = variant === 'hero' ? 'btn btn--compact btn--accent-outline' : 'btn btn--small'
  const isDone = progress.status === 'done'

  if (progress.isSkipped) {
    return (
      <button type="button" className={`${size} step-undo`} onClick={() => onToggle(step.id, false)}>
        Undo skip
      </button>
    )
  }
  if (progress.isManual) {
    return (
      <button
        type="button"
        className={isDone ? `${size} step-undo` : size}
        onClick={() => onToggle(step.id, !isDone)}
      >
        {isDone ? 'Undo' : 'Mark done'}
      </button>
    )
  }
  if (step.skip && !isDone) {
    return (
      <button type="button" className={size} onClick={() => onToggle(step.id, true)}>
        {step.skip.label}
      </button>
    )
  }
  return null
}
