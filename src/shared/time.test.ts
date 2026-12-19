import { describe, expect, it } from 'vitest'
import { nextUtcTimeOfDay, startOfUtcDay } from '@shared/time.ts'

describe('nextUtcTimeOfDay', () => {
  it('returns_today_when_the_time_is_still_ahead', () => {
    expect(nextUtcTimeOfDay(new Date('2026-03-04T05:00:00Z'), 8).toISOString()).toBe('2026-03-04T08:00:00.000Z')
  })

  it('returns_tomorrow_when_now_is_exactly_the_time', () => {
    expect(nextUtcTimeOfDay(new Date('2026-03-04T00:00:00Z'), 0).toISOString()).toBe('2026-03-05T00:00:00.000Z')
  })

  it('honours_the_minute', () => {
    expect(nextUtcTimeOfDay(new Date('2026-03-04T07:45:00Z'), 7, 30).toISOString()).toBe('2026-03-05T07:30:00.000Z')
  })
})

describe('startOfUtcDay', () => {
  it('drops_the_time_of_day', () => {
    expect(startOfUtcDay(new Date('2026-03-04T23:59:59Z'))).toBe(Date.UTC(2026, 2, 4))
  })
})
