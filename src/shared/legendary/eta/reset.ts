const MS_PER_DAY = 24 * 60 * 60 * 1000
const MS_PER_WEEK = 7 * MS_PER_DAY
const MONDAY = 1
const RESET_HOUR_UTC = 7
const RESET_MINUTE_UTC = 30

/** First weekly reset (Monday 07:30 UTC) strictly after `now`. */
export function nextWeeklyReset(now: Date): Date {
  const candidate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), RESET_HOUR_UTC, RESET_MINUTE_UTC)
  )
  const daysUntilMonday = (MONDAY - candidate.getUTCDay() + 7) % 7
  candidate.setUTCDate(candidate.getUTCDate() + daysUntilMonday)
  return candidate.getTime() > now.getTime() ? candidate : new Date(candidate.getTime() + MS_PER_WEEK)
}

/** Next daily reset (00:00 UTC) strictly after `now`. */
export function nextDailyReset(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
}

/**
 * Date of the `count`-th weekly reset from now. Weekly gates complete on resets, not after
 * 7-day spans, so "3 weeks" on a Sunday means three resets, the first of which is tomorrow.
 */
export function nthWeeklyReset(count: number, now: Date): Date {
  if (count <= 0) return now
  return new Date(nextWeeklyReset(now).getTime() + (count - 1) * MS_PER_WEEK)
}

export function addWeeks(now: Date, weeks: number): Date {
  return new Date(now.getTime() + weeks * MS_PER_WEEK)
}

export { MS_PER_DAY }
