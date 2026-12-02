import { z } from 'zod'
import { fractalAtScale } from '@shared/fractal-scales.ts'

/** /v2/achievements/categories/88 lists today's daily fractal achievements (and `tomorrow`'s). */
export const DAILY_FRACTALS_CATEGORY_ID = 88
export const FRACTAL_TIERS = [1, 2, 3, 4] as const

const RECOMMENDED_PATTERN = /^Daily Recommended Fractal\s*[—–-]\s*Scale (\d+)$/
const TIER_PATTERN = /^Daily Tier (\d) (.+)$/

const dailyFractalSchema = z.object({ achievementId: z.number().int(), isDone: z.boolean() })

export const dailyFractalsSchema = z.object({
  fetchedAt: z.string(),
  /** `name` is null for a scale the scale table doesn't know. */
  recommended: z.array(dailyFractalSchema.extend({ scale: z.number().int(), name: z.string().nullable() })),
  /** One row per fractal of the day, with its Tier 1–4 dailies. */
  fractals: z.array(z.object({ name: z.string(), tiers: z.array(dailyFractalSchema.extend({ tier: z.number().int() })) })),
  /** Daily fractal achievements whose name doesn't match the usual patterns. */
  other: z.array(dailyFractalSchema.extend({ name: z.string() }))
})

export type DailyFractals = z.infer<typeof dailyFractalsSchema>
export type DailyFractalsGroups = Omit<DailyFractals, 'fetchedAt'>

export interface DailyAchievement {
  id: number
  name: string
}

/** Sorts today's daily fractal achievements into recommended scales and per-fractal tiers. */
export function groupDailyFractals(
  achievements: readonly DailyAchievement[],
  doneIds: ReadonlySet<number>
): DailyFractalsGroups {
  const recommended: DailyFractals['recommended'] = []
  const byFractal = new Map<string, DailyFractals['fractals'][number]['tiers']>()
  const other: DailyFractals['other'] = []

  for (const { id, name } of achievements) {
    const isDone = doneIds.has(id)
    const recommendedMatch = RECOMMENDED_PATTERN.exec(name.trim())
    const tierMatch = TIER_PATTERN.exec(name.trim())
    if (recommendedMatch) {
      const scale = Number(recommendedMatch[1])
      recommended.push({ achievementId: id, isDone, scale, name: fractalAtScale(scale) })
    } else if (tierMatch) {
      const fractal = tierMatch[2] ?? ''
      byFractal.set(fractal, [...(byFractal.get(fractal) ?? []), { achievementId: id, isDone, tier: Number(tierMatch[1]) }])
    } else {
      other.push({ achievementId: id, isDone, name })
    }
  }

  return {
    recommended: recommended.sort((a, b) => a.scale - b.scale),
    fractals: [...byFractal]
      .map(([name, tiers]) => ({ name, tiers: tiers.sort((a, b) => a.tier - b.tier) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    other
  }
}

export function countDailyFractals(daily: Readonly<DailyFractalsGroups>): { done: number; total: number } {
  const all = [...daily.recommended, ...daily.fractals.flatMap((fractal) => fractal.tiers), ...daily.other]
  return { done: all.filter((entry) => entry.isDone).length, total: all.length }
}
