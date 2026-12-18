import { STACKING_BOONS } from '@shared/combat-logs.ts'
import type { BoonKey } from '@shared/combat-logs.ts'

const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const BYTES_PER_KB = 1024
const BYTES_PER_MB = BYTES_PER_KB * 1024

/** Fight length as "5:12" (or "1:05:12" past an hour). */
export function formatFightDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / MS_PER_SECOND))
  const hours = Math.floor(totalSeconds / (SECONDS_PER_MINUTE * SECONDS_PER_MINUTE))
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE) % SECONDS_PER_MINUTE
  const seconds = String(totalSeconds % SECONDS_PER_MINUTE).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

export function formatFileSize(bytes: number): string {
  if (bytes >= BYTES_PER_MB) return `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} KB`
}

export function formatDps(dps: number): string {
  return Math.round(dps).toLocaleString()
}

/** Stacking boons show average stacks ("24.5"), the rest uptime ("98%"); null means never applied. */
export function formatBoon(key: BoonKey, value: number | null): string {
  if (value === null) return '—'
  return STACKING_BOONS.has(key) ? value.toFixed(1) : `${Math.round(value)}%`
}
