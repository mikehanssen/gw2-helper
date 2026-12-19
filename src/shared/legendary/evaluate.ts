import type { Check, LegendaryGoal, ProgressSnapshot, Slot, Source, Step, Weight } from '@shared/legendary/tracker-types.ts'
import { CRAFTING_DISCIPLINE_BY_WEIGHT, PIECES_PER_SET, SLOTS } from '@shared/legendary/tracker-types.ts'
import { achievementEntry, singleAchievementId } from '@shared/legendary/snapshot-access.ts'

export type StepStatus = 'done' | 'in-progress' | 'todo' | 'info'

export interface StepProgress {
  status: StepStatus
  /** Present when the check has a measurable quantity (e.g. 120 of 150). */
  current: number | null
  target: number | null
  isManual: boolean
  /** The player chose the step's skip action (e.g. let Lyhr craft). */
  isSkipped?: boolean
}

export interface EvaluationContext {
  goal: LegendaryGoal
  /** Selected armor weight; trinkets have none. */
  weight?: Weight
  /** Tracked armor slots; all six when omitted. */
  slots?: readonly Slot[]
  /** Null while loading or after a failed sync; API checks then read as "todo". */
  snapshot: ProgressSnapshot | null
  manual: ReadonlySet<string>
}

const EMPTY_SNAPSHOT: ProgressSnapshot = {
  fetchedAt: '',
  items: {},
  currencies: {},
  achievements: {},
  masteries: {},
  recipes: [],
  legendaries: [],
  crafting: {},
  endpoints: {}
}

function progress(current: number, target: number): StepProgress {
  const status: StepStatus = current >= target ? 'done' : current > 0 ? 'in-progress' : 'todo'
  return { status, current, target, isManual: false }
}

function flag(isDone: boolean): StepProgress {
  return { status: isDone ? 'done' : 'todo', current: null, target: null, isManual: false }
}

export function sumSources(sources: readonly Source[], counts: Readonly<Record<string, number>>): number {
  return sources.reduce((total, source) => total + (counts[String(source.id)] ?? 0) * source.units, 0)
}

/** Pieces a full goal produces: six armor pieces, or the single trinket or mount. Material `perSet` amounts cover this many. */
export function piecesPerGoal(goal: LegendaryGoal): number {
  return goal.kind === 'armor' ? PIECES_PER_SET : 1
}

/** Pieces the player tracks: the selected armor slots (all six by default), or the single trinket or mount. */
export function piecesTotal(goal: LegendaryGoal, slots: readonly Slot[] = SLOTS): number {
  return goal.kind === 'armor' ? slots.length : 1
}

/** Finished pieces in the Legendary Armory (mounts: unlocked); armor counts only tracked slots of the selected weight. */
export function countCraftedPieces(
  goal: LegendaryGoal,
  weight: Weight | undefined,
  snapshot: ProgressSnapshot | null,
  slots: readonly Slot[] = SLOTS
): number {
  if (goal.kind === 'mount') return achievementEntry(snapshot, goal.unlockAchievementId)?.done ? 1 : 0
  const owned = new Set(snapshot?.legendaries ?? [])
  if (goal.kind === 'trinket') return owned.has(goal.itemId) ? 1 : 0
  if (!weight) return 0
  return slots.filter((slot) => owned.has(goal.pieces[weight][slot])).length
}

/** Every tracked piece is in the Legendary Armory: the trinket, or the tracked slots of the selected weight. */
export function isGoalOwned(
  goal: LegendaryGoal,
  weight: Weight | undefined,
  snapshot: ProgressSnapshot | null,
  slots: readonly Slot[] = SLOTS
): boolean {
  return countCraftedPieces(goal, weight, snapshot, slots) === piecesTotal(goal, slots)
}

/** Each piece consumes an equal share of `perSet`, so the need covers only the pieces still to craft. */
export function scaledTarget(perSet: number, piecesLeft: number, piecesPerSet: number = PIECES_PER_SET): number {
  return Math.ceil((perSet * piecesLeft) / piecesPerSet)
}

/** Remaining need for a material across the tracked pieces not yet crafted. */
export function remainingNeed(
  perSet: number,
  goal: LegendaryGoal,
  weight: Weight | undefined,
  snapshot: ProgressSnapshot | null,
  slots: readonly Slot[] = SLOTS
): number {
  const piecesLeft = piecesTotal(goal, slots) - countCraftedPieces(goal, weight, snapshot, slots)
  return scaledTarget(perSet, piecesLeft, piecesPerGoal(goal))
}

function evaluateAchievements(ids: readonly number[], snapshot: ProgressSnapshot): StepProgress {
  if (ids.length === 1) {
    const entry = snapshot.achievements[String(ids[0])]
    if (!entry) return flag(false)
    if (entry.done) return { status: 'done', current: entry.max, target: entry.max, isManual: false }
    return progress(entry.current, entry.max)
  }
  const doneCount = ids.filter((id) => achievementEntry(snapshot, id)?.done === true).length
  return progress(doneCount, ids.length)
}

/** Done when the achievement is or the bit is reported. */
export function isAchievementBitDone(id: number, bit: number, snapshot: ProgressSnapshot | null): boolean {
  const entry = achievementEntry(snapshot, id)
  return entry !== undefined && (entry.done || entry.bits.includes(bit))
}

/** Chain bits complete in order, so `current` moving past a bit also marks it done. */
function isChainBitDone(id: number, bit: number, snapshot: ProgressSnapshot | null): boolean {
  const current = achievementEntry(snapshot, id)?.current ?? 0
  return isAchievementBitDone(id, bit, snapshot) || current > bit
}

export function evaluateCheck(check: Check, context: Readonly<EvaluationContext>): StepProgress {
  const snapshot = context.snapshot ?? EMPTY_SNAPSHOT
  switch (check.kind) {
    case 'info':
      return { status: 'info', current: null, target: null, isManual: false }
    case 'manual':
      // Manual checks are resolved by evaluateStep, which knows the step id.
      return { ...flag(false), isManual: true }
    case 'achievement':
      return evaluateAchievements(check.ids, snapshot)
    case 'achievement-bit':
      return flag(isChainBitDone(check.id, check.bit, context.snapshot))
    case 'mastery': {
      const level = snapshot.masteries[String(check.masteryId)]
      // Levels are 0-based; report them 1-based so "5 / 5" reads naturally.
      return progress(level === undefined ? 0 : level + 1, check.level + 1)
    }
    case 'recipe':
      return flag(check.ids.some((id) => snapshot.recipes.includes(id)))
    case 'crafting': {
      const discipline = check.discipline ?? (context.weight && CRAFTING_DISCIPLINE_BY_WEIGHT[context.weight])
      return progress(discipline ? (snapshot.crafting[discipline] ?? 0) : 0, check.rating)
    }
    case 'legendary':
      return progress(
        countCraftedPieces(context.goal, context.weight, context.snapshot, context.slots),
        piecesTotal(context.goal, context.slots)
      )
    case 'amount': {
      const current =
        sumSources(check.items, snapshot.items) + sumSources(check.currencies, snapshot.currencies)
      return progress(current, remainingNeed(check.perSet, context.goal, context.weight, context.snapshot, context.slots))
    }
  }
}

export function evaluateStep(step: Step, context: Readonly<EvaluationContext>): StepProgress {
  if (step.skip && context.manual.has(step.id)) {
    return { status: 'done', current: null, target: null, isManual: false, isSkipped: true }
  }
  if (step.check.kind === 'manual') {
    return { ...flag(context.manual.has(step.id)), isManual: true }
  }
  return evaluateCheck(step.check, context)
}

/** Completion per sub-step; a finished achievement counts every bit as done. */
export function evaluateSubSteps(step: Step, snapshot: ProgressSnapshot | null): boolean[] {
  const subSteps = step.subSteps ?? []
  const achievementId = singleAchievementId(step)
  if (achievementId === null) return subSteps.map(() => false)
  const entry = achievementEntry(snapshot, achievementId)
  const completedBits = new Set(entry?.bits ?? [])
  return subSteps.map((subStep) => entry?.done === true || completedBits.has(subStep.bit))
}

export interface PhaseSummary {
  done: number
  /** Excludes info steps, which have nothing to complete. */
  total: number
}

export function summarizeProgress(results: readonly StepProgress[]): PhaseSummary {
  const actionable = results.filter((result) => result.status !== 'info')
  return { done: actionable.filter((result) => result.status === 'done').length, total: actionable.length }
}
