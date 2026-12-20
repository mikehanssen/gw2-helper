import { describe, expect, it } from 'vitest'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import {
  daySchedule,
  isActive,
  nextWorldBoss,
  occurrencesBetween,
  timelineSpans,
  upcomingOccurrences,
  upcomingWorldBosses
} from '@shared/event-timers/event-schedule.ts'
import type { EventMeta } from '@shared/event-timers/event-schedule.ts'

const MINUTES_PER_DAY = 24 * 60

function utc(time: string): Date {
  return new Date(`2026-12-02T${time}:00Z`)
}

function findMeta(id: string): EventMeta {
  const meta = EVENT_METAS.find((entry) => entry.id === id)
  if (!meta) throw new Error(`Missing meta ${id}`)
  return meta
}

const CROSSING_MIDNIGHT: EventMeta = {
  id: 'test',
  category: 'Test',
  name: 'Test',
  isWorldBoss: false,
  segments: { 1: { name: 'Boss', wikiPage: 'Boss' } },
  partial: [[0, 90]],
  pattern: [[1, 60], [0, 60]]
}

describe('daySchedule', () => {
  it('test_daySchedule_everyMeta_coversExactlyOneDay', () => {
    for (const meta of EVENT_METAS) {
      const steps = daySchedule(meta)
      expect(steps[0]?.startMinute, meta.id).toBe(0)
      expect(steps.at(-1)?.endMinute, meta.id).toBe(MINUTES_PER_DAY)
      steps.slice(1).forEach((step, index) => expect(step.startMinute).toBe(steps[index]?.endMinute))
    }
  })

  it('test_daySchedule_patternOverrunsMidnight_cutsLastStep', () => {
    const steps = daySchedule(CROSSING_MIDNIGHT)
    expect(steps.at(-1)).toEqual({ segmentId: 1, startMinute: 1410, endMinute: 1440 })
  })
})

describe('occurrencesBetween', () => {
  it('test_occurrencesBetween_worldBosses_matchWikiRotation', () => {
    const names = occurrencesBetween(findMeta('core-wb'), utc('00:00'), utc('01:00')).map((entry) => entry.segment.name)
    expect(names).toEqual(['Admiral Taidha Covington', 'Svanir Shaman Chief', 'Megadestroyer', 'Fire Elemental'])
  })

  it('test_occurrencesBetween_tequatl_spawnsAtMidnightUtc', () => {
    const [first] = occurrencesBetween(findMeta('core-hwb'), utc('00:00'), utc('00:30'))
    expect(first?.segment.name).toBe('Tequatl the Sunless')
    expect(first?.start).toEqual(utc('00:00'))
    expect(first?.end).toEqual(utc('00:30'))
  })

  it('test_occurrencesBetween_skipsIdleSegments', () => {
    const occurrences = occurrencesBetween(CROSSING_MIDNIGHT, utc('00:00'), utc('04:00'))
    expect(occurrences.map((entry) => entry.start)).toEqual([utc('01:30'), utc('03:30')])
  })

  it('test_occurrencesBetween_runningAtFrom_isIncluded', () => {
    const [first] = occurrencesBetween(findMeta('core-wb'), utc('00:10'), utc('00:20'))
    expect(first?.start).toEqual(utc('00:00'))
  })

  it('test_occurrencesBetween_fromLateYesterday_includesBothDays', () => {
    const occurrences = occurrencesBetween(findMeta('core-hwb'), new Date('2026-12-01T23:10:00Z'), utc('00:10'))
    expect(occurrences.map((entry) => entry.segment.name)).toEqual(['Karka Queen', 'Tequatl the Sunless'])
    expect(occurrences[0]?.start).toEqual(new Date('2026-12-01T23:00:00Z'))
  })
})

describe('upcomingOccurrences', () => {
  it('test_upcomingOccurrences_sortsByStart', () => {
    const starts = upcomingOccurrences(EVENT_METAS, utc('10:07'), 120).map((entry) => entry.start.getTime())
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(starts.length).toBeGreaterThan(0)
  })
})

describe('isActive', () => {
  it('test_isActive_endIsExclusive', () => {
    const [occurrence] = occurrencesBetween(findMeta('core-wb'), utc('00:00'), utc('00:15'))
    if (!occurrence) throw new Error('Expected an occurrence')
    expect(isActive(occurrence, utc('00:14'))).toBe(true)
    expect(isActive(occurrence, utc('00:15'))).toBe(false)
  })
})

describe('nextWorldBoss', () => {
  it('test_nextWorldBoss_midSpawn_returnsFollowingBoss', () => {
    const next = nextWorldBoss(EVENT_METAS, utc('00:05'))
    expect(next?.segment.name).toBe('Svanir Shaman Chief')
    expect(next?.start).toEqual(utc('00:15'))
  })

  it('test_nextWorldBoss_ignoresMapMetas', () => {
    expect(nextWorldBoss(EVENT_METAS, utc('12:01'))?.meta.isWorldBoss).toBe(true)
  })

  it('test_nextWorldBoss_noWorldBossMetas_returnsNull', () => {
    expect(nextWorldBoss([CROSSING_MIDNIGHT], utc('00:00'))).toBeNull()
  })
})

describe('upcomingWorldBosses', () => {
  it('test_upcomingWorldBosses_midSpawn_listsLaterBossesInOrder', () => {
    const upcoming = upcomingWorldBosses(EVENT_METAS, utc('00:05'), 60)
    const starts = upcoming.map((occurrence) => occurrence.start.getTime())
    expect(upcoming.length).toBeGreaterThan(1)
    expect(upcoming[0]?.segment.name).toBe('Svanir Shaman Chief')
    expect(upcoming.every((occurrence) => occurrence.meta.isWorldBoss)).toBe(true)
    expect(starts.every((start) => start >= utc('00:05').getTime() && start < utc('01:05').getTime())).toBe(true)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
  })

  it('test_upcomingWorldBosses_predicate_excludesFilteredBosses', () => {
    const upcoming = upcomingWorldBosses(
      EVENT_METAS,
      utc('00:05'),
      60,
      (occurrence) => occurrence.segment.name !== 'Svanir Shaman Chief'
    )
    expect(upcoming.map((occurrence) => occurrence.segment.name)).not.toContain('Svanir Shaman Chief')
  })
})

describe('timelineSpans', () => {
  it('test_timelineSpans_clipsToWindowEdges', () => {
    const spans = timelineSpans(findMeta('core-wb'), utc('00:10'), 20)
    expect(spans.map(({ offsetMinutes, lengthMinutes }) => [offsetMinutes, lengthMinutes])).toEqual([
      [0, 5],
      [5, 15]
    ])
  })

  it('test_timelineSpans_skipsIdleTime', () => {
    const spans = timelineSpans(CROSSING_MIDNIGHT, utc('00:00'), 120)
    expect(spans).toHaveLength(1)
    expect(spans[0]?.offsetMinutes).toBe(90)
    expect(spans[0]?.lengthMinutes).toBe(30)
  })
})
