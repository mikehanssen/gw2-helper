import type { Check, LegendaryGoal, ProgressSnapshot, Source, Step, Weight } from '@shared/legendary/tracker-types.ts'
import { CRAFTING_DISCIPLINE_BY_WEIGHT, PIECES_PER_SET } from '@shared/legendary/tracker-types.ts'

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

/** Pieces a goal produces: six armor pieces, or the single trinket. */
export function piecesTotal(goal: LegendaryGoal): number {
  return goal.kind === 'armor' ? PIECES_PER_SET : 1
}

/** Finished pieces in the Legendary Armory; armor counts only the selected weight. */
export function countCraftedPieces(
  goal: LegendaryGoal,
  weight: Weight | undefined,
  snapshot: ProgressSnapshot | null
): number {
  const owned = new Set(snapshot?.legendaries ?? [])
  if (goal.kind === 'trinket') return owned.has(goal.itemId) ? 1 : 0
  if (!weight) return 0
  return Object.values(goal.pieces[weight]).filter((itemId) => owned.has(itemId)).length
}

/** The finished legendary is in the Legendary Armory: the trinket, or all six pieces of the selected weight. */
export function isGoalOwned(goal: LegendaryGoal, weight: Weight | undefined, snapshot: ProgressSnapshot | null): boolean {
  return countCraftedPieces(goal, weight, snapshot) === piecesTotal(goal)
}

/** Crafting consumes inputs, so the remaining need shrinks with every finished piece. */
export function scaledTarget(perSet: number, craftedPieces: number, totalPieces: number = PIECES_PER_SET): number {
  return Math.ceil((perSet * (totalPieces - craftedPieces)) / totalPieces)
}

function evaluateAchievements(ids: readonly number[], snapshot: ProgressSnapshot): StepProgress {
  if (ids.length === 1) {
    const entry = snapshot.achievements[String(ids[0])]
    if (!entry) return flag(false)
    if (entry.done) return { status: 'done', current: entry.max, target: entry.max, isManual: false }
    return progress(entry.current, entry.max)
  }
  const doneCount = ids.filter((id) => snapshot.achievements[String(id)]?.done === true).length
  return progress(doneCount, ids.length)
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
      return progress(countCraftedPieces(context.goal, context.weight, context.snapshot), piecesTotal(context.goal))
    case 'amount': {
      const current =
        sumSources(check.items, snapshot.items) + sumSources(check.currencies, snapshot.currencies)
      const crafted = countCraftedPieces(context.goal, context.weight, context.snapshot)
      return progress(current, scaledTarget(check.perSet, crafted, piecesTotal(context.goal)))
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
  if (step.check.kind !== 'achievement' || step.check.ids.length !== 1) return subSteps.map(() => false)
  const entry = snapshot?.achievements[String(step.check.ids[0])]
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
