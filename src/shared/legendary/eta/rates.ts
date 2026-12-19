import { z } from 'zod'
import { idCountsSchema } from '@shared/schemas.ts'
import { sumSources } from '@shared/legendary/evaluate.ts'
import { MS_PER_DAY } from '@shared/legendary/eta/reset.ts'
import type { LegendaryGoal, Source } from '@shared/legendary/tracker-types.ts'

const countsSchema = idCountsSchema

/** One stored sync per UTC day, reduced to what rate calculation needs. */
export const historyEntrySchema = z.object({
  /** UTC date, YYYY-MM-DD. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: countsSchema,
  currencies: countsSchema,
  /**
   * Which IDs the entry tracked (see `trackingKeyOf`). Entries only store tracked IDs, so an ID added later
   * would read as 0 in older entries; rates only compare entries with the same key. Absent before 2026-12.
   */
  trackingKey: z.string().optional()
})

export type HistoryEntry = z.infer<typeof historyEntrySchema>

const RATE_WINDOW_DAYS = 28
const MIN_HISTORY_DAYS = 7
const DAYS_PER_WEEK = 7

interface MaterialSources {
  items: Source[]
  currencies: Source[]
}

/** Union of each material's sources across goals (e.g. Obsidian Shards credit both Expertise and Prowess). */
function sourcesByMaterial(goals: readonly LegendaryGoal[]): Map<string, MaterialSources> {
  const byMaterial = new Map<string, MaterialSources>()
  for (const material of goals.flatMap((goal) => goal.materials)) {
    const current = byMaterial.get(material.id) ?? { items: [], currencies: [] }
    const merge = (existing: readonly Source[], added: readonly Source[]) => [
      ...existing,
      ...added.filter((source) => !existing.some((known) => known.id === source.id))
    ]
    byMaterial.set(material.id, {
      items: merge(current.items, material.check.items),
      currencies: merge(current.currencies, material.check.currencies)
    })
  }
  return byMaterial
}

function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY
}

/**
 * Average weekly gain per material over the last 28 days, credited the same way as the material
 * bars. Returns nothing for a material until at least 7 days of history exist, and ignores
 * flat or falling stock (spending is not income).
 */
export function observedWeeklyRates(
  history: readonly HistoryEntry[],
  goals: readonly LegendaryGoal[]
): Record<string, number> {
  const latest = [...history].sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  if (!latest) return {}
  const sorted = history
    .filter((entry) => entry.trackingKey === latest.trackingKey)
    .sort((a, b) => a.date.localeCompare(b.date))
  const start = sorted.find((entry) => daysBetween(entry.date, latest.date) <= RATE_WINDOW_DAYS)
  if (!start) return {}
  const days = daysBetween(start.date, latest.date)
  if (days < MIN_HISTORY_DAYS) return {}

  const credited = (entry: HistoryEntry, sources: MaterialSources) =>
    sumSources(sources.items, entry.items) + sumSources(sources.currencies, entry.currencies)

  const rates: Record<string, number> = {}
  for (const [materialId, sources] of sourcesByMaterial(goals)) {
    const perWeek = ((credited(latest, sources) - credited(start, sources)) / days) * DAYS_PER_WEEK
    if (perWeek > 0) rates[materialId] = perWeek
  }
  return rates
}
