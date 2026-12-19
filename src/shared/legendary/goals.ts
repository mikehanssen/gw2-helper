import { MOUNT_GOALS } from '@shared/legendary/mounts/index.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'
import type { Check, GoalId, LegendaryGoal, PiecePart } from '@shared/legendary/tracker-types.ts'
import { WEIGHTS } from '@shared/legendary/tracker-types.ts'
import { goalSteps } from '@shared/legendary/snapshot-access.ts'

/** Armor sets, trinkets, then mounts; also the order in which non-priority goals receive shared stock. */
export const LEGENDARY_GOALS: readonly LegendaryGoal[] = [...LEGENDARY_SETS, ...LEGENDARY_TRINKETS, ...MOUNT_GOALS]

export function findGoal(goalId: GoalId): LegendaryGoal {
  const goal = LEGENDARY_GOALS.find((candidate) => candidate.id === goalId)
  if (!goal) throw new Error(`Unknown legendary goal ${goalId}`)
  return goal
}

const ALL_STEPS = LEGENDARY_GOALS.flatMap(goalSteps)

/** Step IDs the user may toggle by hand: manual steps plus API steps that can be skipped. IPC rejects any other key. */
export const MANUAL_STEP_IDS: ReadonlySet<string> = new Set(
  ALL_STEPS.filter((step) => step.check.kind === 'manual' || step.skip !== undefined).map((step) => step.id)
)

function pieceRecipeItemIds(part: PiecePart): number[] {
  return part.kind === 'slot-item'
    ? WEIGHTS.flatMap((weight) => Object.values(part.itemIds[weight]))
    : part.variants.map((variant) => variant.itemId)
}

/** Item IDs that make up the finished legendary (armor parts or trinket components); mounts have none. */
function recipeItemIds(goal: LegendaryGoal): number[] {
  switch (goal.kind) {
    case 'armor':
      return goal.pieceRecipe.flatMap(pieceRecipeItemIds)
    case 'trinket':
      return goal.components.flatMap((component) => component.itemIds)
    case 'mount':
      return []
  }
}

/** Finished legendary item IDs as listed in the Legendary Armory; mounts are not in it. */
function finishedItemIds(goal: LegendaryGoal): number[] {
  switch (goal.kind) {
    case 'armor':
      return WEIGHTS.flatMap((weight) => Object.values(goal.pieces[weight]))
    case 'trinket':
      return [goal.itemId]
    case 'mount':
      return []
  }
}

/** Achievements read outside step checks: mount unlocks and the collections that consume materials. */
function goalAchievementIds(goal: LegendaryGoal): number[] {
  const consumers = goal.materials.flatMap((material) => (material.consumedBy ? [material.consumedBy.achievementId] : []))
  return goal.kind === 'mount' ? [goal.unlockAchievementId, ...consumers] : consumers
}

export interface TrackedIds {
  items: ReadonlySet<number>
  currencies: ReadonlySet<number>
  achievements: ReadonlySet<number>
  masteries: ReadonlySet<number>
  recipes: ReadonlySet<number>
  legendaries: ReadonlySet<number>
}

/** FNV-1a over the sorted item and currency IDs: changes whenever the tracker starts reading new stock. */
export function trackingKeyOf(ids: Readonly<TrackedIds>): string {
  const text = `${[...ids.items].sort((a, b) => a - b).join(',')}|${[...ids.currencies].sort((a, b) => a - b).join(',')}`
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

function allChecks(goals: readonly LegendaryGoal[]): Check[] {
  return goals.flatMap((goal) => [
    ...goal.phases.flatMap((phase) => phase.steps.map((step) => step.check)),
    ...goal.materials.map((material) => material.check)
  ])
}

/** Every GW2 ID the tracker reads, so the progress snapshot only carries what the UI needs. */
export function collectTrackedIds(goals: readonly LegendaryGoal[] = LEGENDARY_GOALS): TrackedIds {
  const checks = allChecks(goals)
  const ofKind = <K extends Check['kind']>(kind: K) =>
    checks.filter((check): check is Extract<Check, { kind: K }> => check.kind === kind)

  return {
    items: new Set([
      ...ofKind('amount').flatMap((check) => check.items.map((source) => source.id)),
      ...goals.flatMap(recipeItemIds)
    ]),
    currencies: new Set(ofKind('amount').flatMap((check) => check.currencies.map((source) => source.id))),
    achievements: new Set([
      ...ofKind('achievement').flatMap((check) => check.ids),
      ...ofKind('achievement-bit').map((check) => check.id),
      ...goals.flatMap(goalAchievementIds)
    ]),
    masteries: new Set(ofKind('mastery').map((check) => check.masteryId)),
    recipes: new Set(ofKind('recipe').flatMap((check) => check.ids)),
    legendaries: new Set(goals.flatMap(finishedItemIds))
  }
}
