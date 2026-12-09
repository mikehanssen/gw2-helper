import { z } from 'zod'
import { nextDailyReset, nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import { PACT_AGENTS } from '@shared/pact-supply-agents.ts'
import { PROVISIONER_TAB_NAMES } from '@shared/provisioner-tokens.ts'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MS_PER_WEEK = 7 * MS_PER_DAY

export const CHECKLIST_IDS = ['provisioner-tokens', 'pact-agents'] as const

export const checklistIdSchema = z.enum(CHECKLIST_IDS)
export type ChecklistId = z.infer<typeof checklistIdSchema>

/** Items that may be ticked, so saved files only ever hold known names. */
export const CHECKLIST_ITEMS: Readonly<Record<ChecklistId, readonly string[]>> = {
  'provisioner-tokens': PROVISIONER_TAB_NAMES,
  'pact-agents': PACT_AGENTS.map((agent) => agent.name)
}

/** Ticks clear when the purchase limit resets: weekly for provisioner tabs, daily (00:00 UTC) for Pact agents. */
export function checklistPeriodStart(checklistId: ChecklistId, now: Date): string {
  const start =
    checklistId === 'provisioner-tokens'
      ? nextWeeklyReset(now).getTime() - MS_PER_WEEK
      : nextDailyReset(now).getTime() - MS_PER_DAY
  return new Date(start).toISOString()
}

export const checklistProgressSchema = z.object({
  /** ISO start of the reset period `done` belongs to. */
  periodStart: z.string(),
  done: z.array(z.string())
})

export type ChecklistProgress = z.infer<typeof checklistProgressSchema>

/** The stored progress if it is from the current period; otherwise an empty one. */
export function checklistProgressForPeriod(
  stored: Readonly<ChecklistProgress> | null,
  periodStart: string
): ChecklistProgress {
  return stored?.periodStart === periodStart ? stored : { periodStart, done: [] }
}

export function withChecklistItemDone(
  progress: Readonly<ChecklistProgress>,
  item: string,
  isDone: boolean
): ChecklistProgress {
  const others = progress.done.filter((name) => name !== item)
  return { ...progress, done: isDone ? [...others, item] : others }
}
