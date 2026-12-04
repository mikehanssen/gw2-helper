import type { GoalProgress } from '@shared/legendary/derived/goal-progress.ts'
import { isOpen } from '@shared/legendary/derived/goal-progress.ts'
import type { StepProgress } from '@shared/legendary/evaluate.ts'
import type { LegendaryGoal, Step } from '@shared/legendary/tracker-types.ts'

export interface NextStep {
  goal: LegendaryGoal
  step: Step
  progress: StepProgress
  phaseNumber: number
  stepNumber: number
}

function openSteps(goal: LegendaryGoal, progress: GoalProgress): NextStep[] {
  return progress.phases.flatMap((phase) =>
    phase.phase.steps.flatMap((step, index) => {
      const result = phase.results[index]
      return result && isOpen(result)
        ? [{ goal, step, progress: result, phaseNumber: phase.number, stepNumber: phase.firstStepNumber + index }]
        : []
    })
  )
}

/** First open step of every goal, then each goal's second, and so on, so no goal is starved. */
export function nextSteps(
  goals: readonly { goal: LegendaryGoal; progress: GoalProgress }[],
  limit: number
): NextStep[] {
  const queues = goals.map(({ goal, progress }) => openSteps(goal, progress))
  const longest = Math.max(0, ...queues.map((queue) => queue.length))
  const interleaved: NextStep[] = []
  for (let round = 0; round < longest && interleaved.length < limit; round += 1) {
    for (const queue of queues) {
      const step = queue[round]
      if (step && interleaved.length < limit) interleaved.push(step)
    }
  }
  return interleaved
}
