import { evaluateStep, summarizeProgress } from '@shared/legendary/evaluate.ts'
import type { EvaluationContext, PhaseSummary, StepProgress } from '@shared/legendary/evaluate.ts'
import type { Phase, Step } from '@shared/legendary/tracker-types.ts'

export interface PhaseProgress extends PhaseSummary {
  phase: Phase
  /** 1-based phase number in the roadmap. */
  number: number
  /** 1-based number of the phase's first step across the whole roadmap. */
  firstStepNumber: number
  results: readonly StepProgress[]
  isComplete: boolean
}

export interface GoalProgress extends PhaseSummary {
  phases: readonly PhaseProgress[]
  /** Index of the first phase with an incomplete step; equals `phases.length` when everything is done. */
  currentPhaseIndex: number
  /** Whole-number percentage of actionable steps done. */
  percentage: number
}

export function isOpen(progress: StepProgress): boolean {
  return progress.status !== 'done' && progress.status !== 'info'
}

export function goalProgress(context: Readonly<EvaluationContext>): GoalProgress {
  let stepNumber = 1
  const phases = context.goal.phases.map((phase, index): PhaseProgress => {
    const results = phase.steps.map((step: Step) => evaluateStep(step, context))
    const summary = summarizeProgress(results)
    const firstStepNumber = stepNumber
    stepNumber += phase.steps.length
    return { ...summary, phase, number: index + 1, firstStepNumber, results, isComplete: summary.done === summary.total }
  })

  const done = phases.reduce((total, phase) => total + phase.done, 0)
  const total = phases.reduce((total, phase) => total + phase.total, 0)
  const firstOpen = phases.findIndex((phase) => phase.results.some(isOpen))

  return {
    phases,
    done,
    total,
    currentPhaseIndex: firstOpen === -1 ? phases.length : firstOpen,
    percentage: total === 0 ? 100 : Math.round((done / total) * 100)
  }
}
