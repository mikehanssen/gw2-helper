import { BookOpen } from 'lucide-react'
import { StepAction } from '@renderer/components/goal/step-actions.tsx'
import { NoteEditor } from '@renderer/components/notes/note-editor.tsx'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import type { StepProgress } from '@shared/legendary/evaluate.ts'
import type { Step } from '@shared/legendary/tracker-types.ts'
import { stepNoteKey } from '@shared/notes.ts'

interface StepRowProps {
  step: Step
  progress: StepProgress
  onToggle: (stepId: string, isDone: boolean) => void
}

function hasCount(progress: StepProgress): boolean {
  return progress.current !== null && progress.target !== null && progress.target > 0
}

export function StepRow({ step, progress, onToggle }: Readonly<StepRowProps>) {
  const isDone = progress.status === 'done'
  const isApiOnly = !progress.isManual && !step.skip && progress.status !== 'info'

  return (
    <div className={`step-row step-row--${progress.status}`}>
      <StatusCircle status={progress.status} />
      <div className="step-row-body">
        <div className="step-row-title">
          {isDone ? <s>{step.label}</s> : step.label}
          {step.wikiPath && (
            <WikiLink path={step.wikiPath} className="step-row-wiki" ariaLabel={`Open ${step.label} on the wiki`}>
              <BookOpen size={13} strokeWidth={2} aria-hidden="true" />
            </WikiLink>
          )}
        </div>
        {step.detail && <div className="step-row-sub">{step.detail}</div>}
        <NoteEditor noteKey={stepNoteKey(step.id)} subject={step.label} />
      </div>
      <div className="step-row-meta">
        {hasCount(progress) && !isDone && (
          <span className="step-row-count">
            {progress.current?.toLocaleString()} / {progress.target?.toLocaleString()}
          </span>
        )}
        {isApiOnly && (!hasCount(progress) || isDone) && <span className="api-tag">API</span>}
        <StepAction step={step} progress={progress} onToggle={onToggle} />
      </div>
    </div>
  )
}
