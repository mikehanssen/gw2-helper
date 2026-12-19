import type { LegendaryGoal, ProgressSnapshot, Step } from '@shared/legendary/tracker-types.ts'

type AchievementEntry = ProgressSnapshot['achievements'][string]

export function achievementEntry(snapshot: ProgressSnapshot | null, id: number): AchievementEntry | undefined {
  return snapshot?.achievements[String(id)]
}

export function ownedItemCount(snapshot: ProgressSnapshot | null, itemId: number): number {
  return snapshot?.items[String(itemId)] ?? 0
}

/** The achievement ID of a step checked against exactly one achievement, else null. */
export function singleAchievementId(step: Step): number | null {
  return step.check.kind === 'achievement' && step.check.ids.length === 1 ? (step.check.ids[0] ?? null) : null
}

export function goalSteps(goal: LegendaryGoal): Step[] {
  return goal.phases.flatMap((phase) => phase.steps)
}
