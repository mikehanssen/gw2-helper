import type { CSSProperties } from 'react'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { formatClockTime } from '@renderer/lib/format.ts'
import { useCopyToClipboard } from '@renderer/lib/use-copy-to-clipboard.ts'
import { isActive, timelineSpans } from '@shared/event-timers/event-schedule.ts'
import type { EventMeta, TimelineSpan } from '@shared/event-timers/event-schedule.ts'

const MS_PER_MINUTE = 60_000
const TICK_MINUTES = 15
/** Bars take the category's hue, like the wiki's colour per expansion. */
const CATEGORY_HUES: Readonly<Record<string, number>> = {
  'Core Tyria': 0,
  'Living World Season 2': 45,
  'Heart of Thorns': 75,
  'Living World Season 3': 150,
  'Path of Fire': 320,
  'Living World Season 4': 280,
  'The Icebrood Saga': 200,
  'End of Dragons': 170,
  'Secrets of the Obscure': 240,
  'Janthir Wilds': 25,
  'Visions of Eternity': 340,
  'Public Instances': 260
}
const DEFAULT_HUE = 220

export interface TimelineWindow {
  start: Date
  /** Minutes shown in full; the rest of `totalMinutes` is the dimmed "next period" preview. */
  periodMinutes: number
  totalMinutes: number
}

interface EventTimelineProps {
  metas: readonly EventMeta[]
  range: TimelineWindow
  now: Date
}

function groupByCategory(metas: readonly EventMeta[]): ReadonlyArray<{ category: string; metas: EventMeta[] }> {
  const categories = [...new Set(metas.map((meta) => meta.category))]
  return categories.map((category) => ({ category, metas: metas.filter((meta) => meta.category === category) }))
}

function percent(minutes: number, totalMinutes: number): string {
  return `${(minutes / totalMinutes) * 100}%`
}

function ChatCode({ code, name }: Readonly<{ code: string; name: string }>) {
  const { copyState, copy } = useCopyToClipboard()
  return (
    <button
      type="button"
      className="timeline-chat-code"
      onClick={() => copy(code)}
      aria-label={`Copy waypoint for ${name}`}
    >
      {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : code}
    </button>
  )
}

function segmentClassName(span: TimelineSpan, index: number, now: Date): string {
  const classes = ['timeline-segment']
  if (index % 2 === 1) classes.push('timeline-segment--alt')
  if (isActive(span.occurrence, now)) classes.push('timeline-segment--active')
  else if (span.occurrence.end.getTime() <= now.getTime()) classes.push('timeline-segment--past')
  return classes.join(' ')
}

function TimelineRow({ meta, range, now }: Readonly<{ meta: EventMeta; range: TimelineWindow; now: Date }>) {
  const spans = timelineSpans(meta, range.start, range.totalMinutes)
  return (
    <div className="timeline-row">
      <h3 className="timeline-row-label">{meta.name}</h3>
      <ol className="timeline-track" aria-label={meta.name}>
        {spans.map((span, index) => {
          const { segment, start } = span.occurrence
          return (
            <li
              key={start.getTime()}
              className={segmentClassName(span, index, now)}
              style={{
                left: percent(span.offsetMinutes, range.totalMinutes),
                width: percent(span.lengthMinutes, range.totalMinutes)
              }}
              title={`${formatClockTime(start)} – ${segment.name}`}
            >
              <WikiLink path={segment.wikiPage} className="timeline-segment-name">
                {segment.name}
              </WikiLink>
              {segment.chatLink && <ChatCode code={segment.chatLink} name={segment.name} />}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function TimelineAxis({ range, now }: Readonly<{ range: TimelineWindow; now: Date }>) {
  const tickOffsets = Array.from({ length: range.periodMinutes / TICK_MINUTES + 1 }, (_, index) => index * TICK_MINUTES)
  const nowMinutes = (now.getTime() - range.start.getTime()) / MS_PER_MINUTE
  const isNowVisible = nowMinutes >= 0 && nowMinutes <= range.totalMinutes

  return (
    <div className="timeline-axis" aria-hidden="true">
      <div />
      <div className="timeline-ticks">
        {tickOffsets.map((offset) => (
          <span key={offset} className="timeline-tick" style={{ left: percent(offset, range.totalMinutes) }}>
            {formatClockTime(new Date(range.start.getTime() + offset * MS_PER_MINUTE))}
          </span>
        ))}
        <span className="timeline-next-label" style={{ left: percent(range.periodMinutes, range.totalMinutes) }}>
          Next
        </span>
        {isNowVisible && (
          <span className="timeline-now-label" style={{ left: percent(nowMinutes, range.totalMinutes) }}>
            {formatClockTime(now)}
          </span>
        )}
      </div>
    </div>
  )
}

/** The wiki's event timer: one bar per map, segments placed by time, a line at the current time. */
export function EventTimeline({ metas, range, now }: Readonly<EventTimelineProps>) {
  const nowMinutes = (now.getTime() - range.start.getTime()) / MS_PER_MINUTE
  const isNowVisible = nowMinutes >= 0 && nowMinutes <= range.totalMinutes
  const style = {
    '--now-position': nowMinutes / range.totalMinutes,
    '--next-position': range.periodMinutes / range.totalMinutes
  } as CSSProperties

  return (
    <div className="timeline" style={style}>
      <TimelineAxis range={range} now={now} />
      {groupByCategory(metas).map(({ category, metas: categoryMetas }) => (
        <section
          key={category}
          className="timeline-category"
          style={{ '--hue': CATEGORY_HUES[category] ?? DEFAULT_HUE } as CSSProperties}
          aria-label={category}
        >
          <h2 className="timeline-category-title">{category}</h2>
          {categoryMetas.map((meta) => (
            <TimelineRow key={meta.id} meta={meta} range={range} now={now} />
          ))}
        </section>
      ))}
      <div className="timeline-next-period" aria-hidden="true" />
      {isNowVisible && <div className="timeline-now" aria-hidden="true" />}
    </div>
  )
}
