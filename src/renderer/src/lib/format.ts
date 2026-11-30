import { COPPER_PER_GOLD } from '@shared/legendary/tracker-types.ts'

const COPPER_PER_SILVER = 100

export function formatGold(copper: number): string {
  const rounded = Math.round(copper)
  const gold = Math.floor(rounded / COPPER_PER_GOLD)
  const silver = Math.floor((rounded % COPPER_PER_GOLD) / COPPER_PER_SILVER)
  return gold > 0 ? `${gold.toLocaleString()}g ${silver}s` : `${silver}s ${rounded % COPPER_PER_SILVER}c`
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
