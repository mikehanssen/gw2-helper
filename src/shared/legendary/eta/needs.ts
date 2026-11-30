import { ASTRAL_WARD_LEVEL_XP } from '@shared/legendary/eta/catalog.ts'
import type { AllocatedMaterial } from '@shared/legendary/eta/allocate.ts'
import { evaluateSubSteps } from '@shared/legendary/evaluate.ts'
import { MASTERY } from '@shared/legendary/gw2-ids.ts'
import type { LegendarySet, ProgressSnapshot, Step } from '@shared/legendary/tracker-types.ts'

export interface Need {
  resourceId: string
  remaining: number
}

function allSteps(set: LegendarySet): Step[] {
  return set.phases.flatMap((phase) => phase.steps)
}

function collectionNeeds(set: LegendarySet, snapshot: ProgressSnapshot | null): Need[] {
  const totals = new Map<string, number>()
  for (const step of allSteps(set)) {
    if (!step.etaResource) continue
    const missing = evaluateSubSteps(step, snapshot).filter((isDone) => !isDone).length
    totals.set(step.etaResource, (totals.get(step.etaResource) ?? 0) + missing)
  }
  return [...totals].map(([resourceId, remaining]) => ({ resourceId, remaining }))
}

/** XP of the untrained levels up to the target; an upper bound, since partial XP is not in the API. */
function masteryNeeds(set: LegendarySet, snapshot: ProgressSnapshot | null): Need[] {
  return allSteps(set).flatMap((step) => {
    if (step.check.kind !== 'mastery' || step.check.masteryId !== MASTERY.astralWard) return []
    const trainedLevel = snapshot?.masteries[String(step.check.masteryId)] ?? -1
    const remaining = ASTRAL_WARD_LEVEL_XP.slice(trainedLevel + 1, step.check.level + 1).reduce(
      (total, xp) => total + xp,
      0
    )
    return [{ resourceId: 'mastery-xp', remaining }]
  })
}

/** Everything still missing for one set, after allocation of shared stock. */
export function collectNeeds(
  set: LegendarySet,
  materials: readonly AllocatedMaterial[],
  snapshot: ProgressSnapshot | null
): Need[] {
  const materialNeeds = materials.map((material) => ({
    resourceId: material.materialId,
    remaining: Math.max(0, material.required - material.owned)
  }))
  return [...materialNeeds, ...collectionNeeds(set, snapshot), ...masteryNeeds(set, snapshot)].filter(
    (need) => need.remaining > 0
  )
}
