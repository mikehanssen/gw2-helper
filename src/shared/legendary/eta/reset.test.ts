import { describe, expect, it } from 'vitest'
import { nextDailyReset, nextWeeklyReset, nthWeeklyReset } from '@shared/legendary/eta/reset.ts'

describe('nextDailyReset', () => {
  it('test_nextDailyReset_midday_isNextMidnightUtc', () => {
    expect(nextDailyReset(new Date('2026-11-30T12:00:00Z')).toISOString()).toBe('2026-12-01T00:00:00.000Z')
  })

  it('test_nextDailyReset_atMidnight_isNextDay', () => {
    expect(nextDailyReset(new Date('2026-11-30T00:00:00Z')).toISOString()).toBe('2026-12-01T00:00:00.000Z')
  })
})

describe('nextWeeklyReset', () => {
  it('test_nextWeeklyReset_sunday_isNextMorning', () => {
    expect(nextWeeklyReset(new Date('2026-11-29T20:00:00Z')).toISOString()).toBe('2026-11-30T07:30:00.000Z')
  })

  it('test_nextWeeklyReset_mondayBeforeReset_isSameDay', () => {
    expect(nextWeeklyReset(new Date('2026-11-30T07:29:00Z')).toISOString()).toBe('2026-11-30T07:30:00.000Z')
  })

  it('test_nextWeeklyReset_mondayAtOrAfterReset_isNextWeek', () => {
    expect(nextWeeklyReset(new Date('2026-11-30T07:30:00Z')).toISOString()).toBe('2026-12-07T07:30:00.000Z')
  })

  it('test_nextWeeklyReset_midweek_isComingMonday', () => {
    expect(nextWeeklyReset(new Date('2026-12-02T12:00:00Z')).toISOString()).toBe('2026-12-07T07:30:00.000Z')
  })
})

describe('nthWeeklyReset', () => {
  it('test_nthWeeklyReset_threeFromSunday_countsTomorrowAsFirst', () => {
    expect(nthWeeklyReset(3, new Date('2026-11-29T20:00:00Z')).toISOString()).toBe('2026-12-14T07:30:00.000Z')
  })

  it('test_nthWeeklyReset_zero_isNow', () => {
    const now = new Date('2026-11-29T20:00:00Z')
    expect(nthWeeklyReset(0, now)).toBe(now)
  })
})
