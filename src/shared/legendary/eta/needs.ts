import { ASTRAL_WARD_LEVEL_XP } from '@shared/legendary/eta/catalog.ts'
import type { AllocatedMaterial } from '@shared/legendary/eta/allocate.ts'
import { evaluateSubSteps } from '@shared/legendary/evaluate.ts'
import { MASTERY } from '@shared/legendary/gw2-ids.ts'
import type { LegendaryGoal, ProgressSnapshot, Step } from '@shared/legendary/tracker-types.ts'
import { achievementEntry, goalSteps, singleAchievementId } from '@shared/legendary/snapshot-access.ts'

export interface Need {
  resourceId: string
  remaining: number
}

/** Single-achievement collections without a sub-step list: unfinished bits from the API's current/max. */
function missingWithoutSubSteps(step: Step, snapshot: ProgressSnapshot | null): number {
  const achievementId = singleAchievementId(step)
  if (achievementId === null) return 0
  const entry = achievementEntry(snapshot, achievementId)
  if (entry?.done) return 0
  return entry && entry.max > 0 ? Math.max(0, entry.max - entry.current) : (step.collectionSize ?? 0)
}

function collectionNeeds(goal: LegendaryGoal, snapshot: ProgressSnapshot | null): Need[] {
  const totals = new Map<string, number>()
  for (const step of goalSteps(goal)) {
    if (!step.etaResource) continue
    const missing = step.subSteps
      ? evaluateSubSteps(step, snapshot).filter((isDone) => !isDone).length
      : missingWithoutSubSteps(step, snapshot)
    totals.set(step.etaResource, (totals.get(step.etaResource) ?? 0) + missing)
  }
  return [...totals].map(([resourceId, remaining]) => ({ resourceId, remaining }))
}

/** XP of the untrained levels up to the target; an upper bound, since partial XP is not in the API. */
function masteryNeeds(goal: LegendaryGoal, snapshot: ProgressSnapshot | null): Need[] {
  return goalSteps(goal).flatMap((step) => {
    if (step.check.kind !== 'mastery' || step.check.masteryId !== MASTERY.astralWard) return []
    const trainedLevel = snapshot?.masteries[String(step.check.masteryId)] ?? -1
    const remaining = ASTRAL_WARD_LEVEL_XP.slice(trainedLevel + 1, step.check.level + 1).reduce(
      (total, xp) => total + xp,
      0
    )
    return [{ resourceId: 'mastery-xp', remaining }]
  })
}

/** Everything still missing for one goal, after allocation of shared stock. */
export function collectNeeds(
  goal: LegendaryGoal,
  materials: readonly AllocatedMaterial[],
  snapshot: ProgressSnapshot | null
): Need[] {
  const materialNeeds = materials.map((material) => ({
    resourceId: material.materialId,
    remaining: Math.max(0, material.required - material.owned)
  }))
  return [...materialNeeds, ...collectionNeeds(goal, snapshot), ...masteryNeeds(goal, snapshot)].filter(
    (need) => need.remaining > 0
  )
}
