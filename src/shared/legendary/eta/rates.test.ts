import { describe, expect, it } from 'vitest'
import { observedWeeklyRates } from '@shared/legendary/eta/rates.ts'
import type { HistoryEntry } from '@shared/legendary/eta/rates.ts'
import { CURRENCY, ITEM } from '@shared/legendary/gw2-ids.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'

function entry(date: string, insight: number, prowess = 0): HistoryEntry {
  return {
    date,
    items: { [String(ITEM.giftOfProwess)]: prowess },
    currencies: { [String(CURRENCY.legendaryInsight)]: insight }
  }
}

describe('observedWeeklyRates', () => {
  it('test_rates_trackingKeyChanged_ignoresOlderEntries', () => {
    // The old entry never tracked Legendary Insight, so its implicit 0 must not count as a starting point.
    const old = { ...entry('2026-11-16', 0), currencies: {}, trackingKey: 'before' }
    const recent = [{ ...entry('2026-11-29', 40), trackingKey: 'after' }, { ...entry('2026-11-30', 50), trackingKey: 'after' }]

    expect(observedWeeklyRates([old, ...recent], LEGENDARY_SETS)).toEqual({})
  })

  it('test_rates_sameTrackingKey_comparesEntries', () => {
    const history = [
      { ...entry('2026-11-23', 10), trackingKey: 'same' },
      { ...entry('2026-11-30', 60), trackingKey: 'same' }
    ]

    expect(observedWeeklyRates(history, LEGENDARY_SETS)['legendary-insight']).toBe(50)
  })

  it('test_rates_lessThanSevenDays_returnsNothing', () => {
    expect(observedWeeklyRates([entry('2026-11-25', 0), entry('2026-11-30', 50)], LEGENDARY_SETS)).toEqual({})
  })

  it('test_rates_sevenDays_returnsWeeklyGain', () => {
    const rates = observedWeeklyRates([entry('2026-11-23', 10), entry('2026-11-30', 60)], LEGENDARY_SETS)

    expect(rates['legendary-insight']).toBeCloseTo(50)
  })

  it('test_rates_craftedIntermediates_countAsIncome', () => {
    // 50 LI spent on two Gifts of Prowess is not a loss.
    const rates = observedWeeklyRates([entry('2026-11-23', 60), entry('2026-11-30', 30, 2)], LEGENDARY_SETS)

    expect(rates['legendary-insight']).toBeCloseTo(20)
  })

  it('test_rates_onlyLast28Days_areUsed', () => {
    const rates = observedWeeklyRates(
      [entry('2026-09-01', 0), entry('2026-11-02', 100), entry('2026-11-30', 200)],
      LEGENDARY_SETS
    )

    expect(rates['legendary-insight']).toBeCloseTo(25)
  })

  it('test_rates_fallingStock_isIgnored', () => {
    expect(observedWeeklyRates([entry('2026-11-23', 60), entry('2026-11-30', 10)], LEGENDARY_SETS)).toEqual({})
  })

  it('test_rates_unsortedInput_isSortedByDate', () => {
    const rates = observedWeeklyRates([entry('2026-11-30', 60), entry('2026-11-23', 10)], LEGENDARY_SETS)

    expect(rates['legendary-insight']).toBeCloseTo(50)
  })

  it('test_rates_noHistory_returnsNothing', () => {
    expect(observedWeeklyRates([], LEGENDARY_SETS)).toEqual({})
  })
})
