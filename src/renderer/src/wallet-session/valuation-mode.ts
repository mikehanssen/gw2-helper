import { valuationModeSchema } from '@shared/loot-value.ts'
import type { ValuationMode } from '@shared/loot-value.ts'

const VALUATION_MODE_STORAGE_KEY = 'gw-helper.loot-valuation-mode'
export const DEFAULT_VALUATION_MODE: ValuationMode = 'instant-sell'

export const VALUATION_MODE_OPTIONS: readonly { value: ValuationMode; label: string }[] = [
  { value: 'instant-sell', label: 'Instant sell' },
  { value: 'listing', label: 'Sell listing' },
  { value: 'vendor', label: 'Vendor' }
]

export function parseValuationMode(raw: string | null): ValuationMode {
  const parsed = valuationModeSchema.safeParse(raw)
  return parsed.success ? parsed.data : DEFAULT_VALUATION_MODE
}

export function readStoredValuationMode(): ValuationMode {
  try {
    return parseValuationMode(window.localStorage.getItem(VALUATION_MODE_STORAGE_KEY))
  } catch {
    return DEFAULT_VALUATION_MODE
  }
}

export function storeValuationMode(mode: ValuationMode): void {
  try {
    window.localStorage.setItem(VALUATION_MODE_STORAGE_KEY, mode)
  } catch {
    // The choice still applies for this session; it only falls back to the default on next launch.
  }
}
