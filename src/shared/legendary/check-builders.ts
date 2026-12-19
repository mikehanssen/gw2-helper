import type { Check, Source } from '@shared/legendary/tracker-types.ts'

type AmountCheck = Extract<Check, { kind: 'amount' }>

/** `[id]` counts one unit per owned item; `[id, units]` counts `units` per owned item. */
export type SourceTuple = readonly [id: number, units?: number]

function toSources(tuples: readonly SourceTuple[]): Source[] {
  return tuples.map(([id, units = 1]) => ({ id, units }))
}

export const MANUAL: Check = { kind: 'manual' }
export const INFO: Check = { kind: 'info' }

export function itemAmount(perSet: number, items: readonly SourceTuple[]): AmountCheck {
  return { kind: 'amount', perSet, items: toSources(items), currencies: [] }
}

export function currencyAmount(
  perSet: number,
  currencyId: number,
  items: readonly SourceTuple[] = []
): AmountCheck {
  return { kind: 'amount', perSet, items: toSources(items), currencies: [{ id: currencyId, units: 1 }] }
}

export function achievementCheck(...ids: number[]): Check {
  return { kind: 'achievement', ids }
}
