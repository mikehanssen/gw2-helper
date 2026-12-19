export const SECONDS_PER_MINUTE = 60
export const SECONDS_PER_HOUR = 3600
export const MINUTES_PER_DAY = 24 * 60
export const MS_PER_MINUTE = 60_000
export const MS_PER_DAY = MINUTES_PER_DAY * MS_PER_MINUTE
export const MS_PER_WEEK = 7 * MS_PER_DAY

export function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

/** Next `hour`:`minute` UTC strictly after `now`. */
export function nextUtcTimeOfDay(now: Date, hour: number, minute = 0): Date {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour, minute)
  return new Date(today > now.getTime() ? today : today + MS_PER_DAY)
}
