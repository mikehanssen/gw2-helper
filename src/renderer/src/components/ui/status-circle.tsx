import { Check } from 'lucide-react'
import type { StepStatus } from '@shared/legendary/evaluate.ts'

const LABELS: Readonly<Record<StepStatus, string>> = {
  done: 'Done',
  'in-progress': 'In progress',
  todo: 'To do',
  info: 'Note'
}

export function StatusCircle({ status }: Readonly<{ status: StepStatus }>) {
  return (
    <span className={`status-circle status-circle--${status}`} role="img" aria-label={LABELS[status]}>
      {status === 'done' && <Check size={14} strokeWidth={3} aria-hidden="true" />}
    </span>
  )
}
