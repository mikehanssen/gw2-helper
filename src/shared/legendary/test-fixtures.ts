import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'

/** Empty, fully synced snapshot for tests; override only what a test cares about. */
export function buildSnapshot(overrides: Partial<ProgressSnapshot> = {}): ProgressSnapshot {
  return {
    fetchedAt: '2026-11-30T12:00:00.000Z',
    items: {},
    currencies: {},
    achievements: {},
    masteries: {},
    recipes: [],
    legendaries: [],
    crafting: {},
    endpoints: {},
    ...overrides
  }
}
