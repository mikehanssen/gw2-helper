import { COPPER_PER_GOLD } from '@shared/legendary/tracker-types.ts'

const COPPER_PER_SILVER = 100

export function formatGold(copper: number): string {
  const rounded = Math.round(copper)
  const gold = Math.floor(rounded / COPPER_PER_GOLD)
  const silver = Math.floor((rounded % COPPER_PER_GOLD) / COPPER_PER_SILVER)
  return gold > 0 ? `${gold.toLocaleString()}g ${silver}s` : `${silver}s ${rounded % COPPER_PER_SILVER}c`
}

/** Signed gold, e.g. "+12g 40s" or "−3s 5c". */
export function formatSignedGold(copper: number): string {
  if (copper === 0) return formatGold(0)
  return `${copper > 0 ? '+' : '−'}${formatGold(Math.abs(copper))}`
}

export function formatWeeks(weeks: number): string {
  if (weeks <= 0) return 'none'
  if (weeks < 1) return '< 1 week'
  const rounded = Math.round(weeks * 10) / 10
  return `${rounded.toLocaleString()} ${rounded === 1 ? 'week' : 'weeks'}`
}

export function formatHours(hours: number): string {
  return hours > 0 ? `${(Math.round(hours * 10) / 10).toLocaleString()} h` : '—'
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatAmount(amount: number): string {
  return Math.ceil(amount).toLocaleString()
}

const MINUTES_PER_HOUR = 60
const HOURS_PER_DAY = 24

/** Time left until `target`: "3h 12m", or "2d 5h" once it is a day or more away. */
export function countdown(target: Date, now: Date): string {
  const minutes = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 60_000))
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  if (hours >= HOURS_PER_DAY) return `${Math.floor(hours / HOURS_PER_DAY)}d ${hours % HOURS_PER_DAY}h`
  return `${hours}h ${minutes % MINUTES_PER_HOUR}m`
}

/** Compact time until `target` for short waits: "8m", "1h 5m". */
export function shortCountdown(target: Date, now: Date): string {
  const minutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60_000))
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  return hours > 0 ? `${hours}h ${minutes % MINUTES_PER_HOUR}m` : `${minutes}m`
}

export function formatClockTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/** Elapsed time between two moments: "12m", "1h 05m". */
export function formatDuration(from: Date, to: Date): string {
  const minutes = Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60_000))
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  return hours > 0 ? `${hours}h ${String(rest).padStart(2, '0')}m` : `${rest}m`
}
