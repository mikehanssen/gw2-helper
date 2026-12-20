import { MINUTES_PER_DAY, MS_PER_DAY, MS_PER_MINUTE, startOfUtcDay } from '@shared/time.ts'

/** A run of one segment: [segment id, duration in minutes]. */
export type ScheduleStep = readonly [segmentId: number, minutes: number]

export interface EventSegment {
  name: string
  /** Wiki page path, e.g. "Defeat_Tequatl_the_Sunless". */
  wikiPage: string
  /** Waypoint chat code, e.g. "[&BNABAAA=]". */
  chatLink?: string
  /** The daily reward the API reports as looted (/v2/account/worldbosses or /mapchests); verified against /v2. */
  loot?: EventLoot
}

export interface EventLoot {
  kind: 'world-boss' | 'map-chest'
  id: string
}

export interface EventMeta {
  id: string
  category: string
  name: string
  isWorldBoss: boolean
  segments: Readonly<Record<number, EventSegment>>
  /** Played once from 00:00 UTC. */
  partial: readonly ScheduleStep[]
  /** Repeated after `partial` until the UTC day is full. */
  pattern: readonly ScheduleStep[]
}

export interface EventOccurrence {
  meta: EventMeta
  segmentId: number
  segment: EventSegment
  start: Date
  end: Date
}

interface DayStep {
  segmentId: number
  startMinute: number
  endMinute: number
}

/** One UTC day of a meta's schedule, idle steps included. The last step is cut off at midnight. */
export function daySchedule(meta: Readonly<EventMeta>): DayStep[] {
  const patternMinutes = meta.pattern.reduce((total, [, minutes]) => total + minutes, 0)
  const steps: DayStep[] = []
  let minute = 0
  const add = ([segmentId, minutes]: ScheduleStep) => {
    if (minute >= MINUTES_PER_DAY) return
    steps.push({ segmentId, startMinute: minute, endMinute: Math.min(minute + minutes, MINUTES_PER_DAY) })
    minute += minutes
  }
  meta.partial.forEach(add)
  // An empty pattern would never fill the day; the partial alone has to cover it then.
  while (patternMinutes > 0 && minute < MINUTES_PER_DAY) meta.pattern.forEach(add)
  return steps
}

/** Non-idle occurrences of `meta` that overlap [from, to). */
export function occurrencesBetween(meta: Readonly<EventMeta>, from: Date, to: Date): EventOccurrence[] {
  const steps = daySchedule(meta)
  const occurrences: EventOccurrence[] = []
  // Start a day early so an occurrence that began before `from` is still found.
  for (let dayStart = startOfUtcDay(from) - MS_PER_DAY; dayStart < to.getTime(); dayStart += MS_PER_DAY) {
    for (const step of steps) {
      const segment = meta.segments[step.segmentId]
      const start = dayStart + step.startMinute * MS_PER_MINUTE
      const end = dayStart + step.endMinute * MS_PER_MINUTE
      if (!segment || end <= from.getTime() || start >= to.getTime()) continue
      occurrences.push({ meta, segmentId: step.segmentId, segment, start: new Date(start), end: new Date(end) })
    }
  }
  return occurrences
}

/** Occurrences of all `metas` that are running or start within `windowMinutes` of `now`, earliest first. */
export function upcomingOccurrences(
  metas: readonly EventMeta[],
  now: Date,
  windowMinutes: number
): EventOccurrence[] {
  const until = new Date(now.getTime() + windowMinutes * MS_PER_MINUTE)
  return metas
    .flatMap((meta) => occurrencesBetween(meta, now, until))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function isActive(occurrence: Readonly<EventOccurrence>, now: Date): boolean {
  return occurrence.start.getTime() <= now.getTime() && now.getTime() < occurrence.end.getTime()
}

/** World bosses that start at or after `now`, within `windowMinutes`, and pass `isIncluded`, earliest first. */
export function upcomingWorldBosses(
  metas: readonly EventMeta[],
  now: Date,
  windowMinutes: number,
  isIncluded: (occurrence: Readonly<EventOccurrence>) => boolean = () => true
): EventOccurrence[] {
  const bosses = metas.filter((meta) => meta.isWorldBoss)
  return upcomingOccurrences(bosses, now, windowMinutes).filter(
    (occurrence) => occurrence.start.getTime() >= now.getTime() && isIncluded(occurrence)
  )
}

/**
 * The first world boss that starts at or after `now` and passes `isIncluded`. Every boss spawns at least daily, so a
 * day ahead always has one unless the predicate excludes them all.
 */
export function nextWorldBoss(
  metas: readonly EventMeta[],
  now: Date,
  isIncluded: (occurrence: Readonly<EventOccurrence>) => boolean = () => true
): EventOccurrence | null {
  return upcomingWorldBosses(metas, now, MINUTES_PER_DAY, isIncluded)[0] ?? null
}

export interface TimelineSpan {
  occurrence: EventOccurrence
  /** Minutes from the window start to where the visible part begins. */
  offsetMinutes: number
  /** Visible length in minutes, clipped to the window. */
  lengthMinutes: number
}

/** Occurrences of `meta` inside a window, clipped to its edges, for drawing as bars on a timeline. */
export function timelineSpans(meta: Readonly<EventMeta>, windowStart: Date, windowMinutes: number): TimelineSpan[] {
  const startMs = windowStart.getTime()
  const endMs = startMs + windowMinutes * MS_PER_MINUTE
  return occurrencesBetween(meta, windowStart, new Date(endMs)).map((occurrence) => {
    const visibleStart = Math.max(occurrence.start.getTime(), startMs)
    const visibleEnd = Math.min(occurrence.end.getTime(), endMs)
    return {
      occurrence,
      offsetMinutes: (visibleStart - startMs) / MS_PER_MINUTE,
      lengthMinutes: (visibleEnd - visibleStart) / MS_PER_MINUTE
    }
  })
}
