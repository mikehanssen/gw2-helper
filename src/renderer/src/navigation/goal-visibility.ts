import type { LegendaryGoal } from '@shared/legendary/tracker-types.ts'

export type GoalKind = LegendaryGoal['kind']
export type GoalVisibility = Readonly<Record<GoalKind, boolean>>

export const GOAL_KINDS: readonly GoalKind[] = ['armor', 'trinket', 'mount']

const GOAL_VISIBILITY_STORAGE_KEY = 'gw-helper.goal-visibility'
export const DEFAULT_GOAL_VISIBILITY: GoalVisibility = { armor: true, trinket: true, mount: true }

/** Keeps the defaults for any kind that is missing or not a boolean, so new kinds start visible. */
export function parseGoalVisibility(raw: string | null): GoalVisibility {
  if (raw === null) return DEFAULT_GOAL_VISIBILITY
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_GOAL_VISIBILITY
    const record = parsed as Record<string, unknown>
    return Object.fromEntries(
      GOAL_KINDS.map((kind) => [kind, typeof record[kind] === 'boolean' ? record[kind] : DEFAULT_GOAL_VISIBILITY[kind]])
    ) as GoalVisibility
  } catch {
    return DEFAULT_GOAL_VISIBILITY
  }
}

export function readStoredGoalVisibility(): GoalVisibility {
  try {
    return parseGoalVisibility(window.localStorage.getItem(GOAL_VISIBILITY_STORAGE_KEY))
  } catch {
    return DEFAULT_GOAL_VISIBILITY
  }
}

export function storeGoalVisibility(visibility: GoalVisibility): void {
  try {
    window.localStorage.setItem(GOAL_VISIBILITY_STORAGE_KEY, JSON.stringify(visibility))
  } catch {
    // The choice still applies for this session; it only falls back to the default on next launch.
  }
}
