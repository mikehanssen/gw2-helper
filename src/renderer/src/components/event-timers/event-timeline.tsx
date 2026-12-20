import type { CSSProperties, ReactNode } from 'react'
import { Bell, BellRing, Check } from 'lucide-react'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { formatClockTime } from '@renderer/lib/format.ts'
import { useCopyToClipboard } from '@renderer/lib/use-copy-to-clipboard.ts'
import { isSegmentLooted } from '@shared/event-timers/event-loot.ts'
import { reminderKey } from '@shared/event-timers/event-reminders.ts'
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

interface SegmentState {
  /** World boss and meta chest IDs looted today. */
  lootedIds: ReadonlySet<string>
  isHidingLooted: boolean
  /** `reminderKey`s of the events with their bell on. */
  remindedKeys: ReadonlySet<string>
  onToggleReminder: (key: string, isReminded: boolean) => void
}

interface EventTimelineProps extends SegmentState {
  metas: readonly EventMeta[]
  range: TimelineWindow
  now: Date
  /** Rendered above the axis and kept in view with it, e.g. the period navigation. */
  controls?: ReactNode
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

function segmentClassName(span: TimelineSpan, index: number, now: Date, isLooted: boolean): string {
  const classes = ['timeline-segment']
  if (index % 2 === 1) classes.push('timeline-segment--alt')
  if (isLooted) classes.push('timeline-segment--looted')
  if (isActive(span.occurrence, now)) classes.push('timeline-segment--active')
  else if (span.occurrence.end.getTime() <= now.getTime()) classes.push('timeline-segment--past')
  return classes.join(' ')
}

interface TimelineRowProps extends SegmentState {
  meta: EventMeta
  range: TimelineWindow
  now: Date
}

interface ReminderBellProps {
  name: string
  isReminded: boolean
  onToggle: () => void
}

function ReminderBell({ name, isReminded, onToggle }: Readonly<ReminderBellProps>) {
  const Icon = isReminded ? BellRing : Bell
  return (
    <button
      type="button"
      className={isReminded ? 'timeline-bell timeline-bell--on' : 'timeline-bell'}
      aria-pressed={isReminded}
      aria-label={`Remind me before ${name}`}
      title={isReminded ? 'Reminder on' : 'Remind me'}
      onClick={onToggle}
    >
      <Icon size={12} strokeWidth={2.5} aria-hidden="true" />
    </button>
  )
}

function TimelineRow({
  meta,
  range,
  now,
  lootedIds,
  isHidingLooted,
  remindedKeys,
  onToggleReminder
}: Readonly<TimelineRowProps>) {
  // Indexes come from the full list so alternating colours stay stable when looted segments are hidden.
  const spans = timelineSpans(meta, range.start, range.totalMinutes)
    .map((span, index) => ({ span, index, isLooted: isSegmentLooted(span.occurrence.segment, lootedIds) }))
    .filter(({ isLooted }) => !(isHidingLooted && isLooted))
  return (
    <div className="timeline-row">
      <h3 className="timeline-row-label">{meta.name}</h3>
      <ol className="timeline-track" aria-label={meta.name}>
        {spans.map(({ span, index, isLooted }) => {
          const { segment, segmentId, start } = span.occurrence
          const key = reminderKey(meta.id, segmentId)
          const isReminded = remindedKeys.has(key)
          return (
            <li
              key={start.getTime()}
              className={segmentClassName(span, index, now, isLooted)}
              style={{
                left: percent(span.offsetMinutes, range.totalMinutes),
                width: percent(span.lengthMinutes, range.totalMinutes)
              }}
              title={`${formatClockTime(start)} – ${segment.name}`}
            >
              <span className="timeline-segment-head">
                {isLooted && <Check size={12} strokeWidth={3} aria-hidden="true" className="timeline-looted-icon" />}
                <WikiLink path={segment.wikiPage} className="timeline-segment-name">
                  {segment.name}
                </WikiLink>
                {isLooted && <span className="visually-hidden">, looted today</span>}
                <ReminderBell
                  name={segment.name}
                  isReminded={isReminded}
                  onToggle={() => onToggleReminder(key, !isReminded)}
                />
              </span>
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
export function EventTimeline({
  metas,
  range,
  now,
  lootedIds,
  isHidingLooted,
  remindedKeys,
  onToggleReminder,
  controls
}: Readonly<EventTimelineProps>) {
  const nowMinutes = (now.getTime() - range.start.getTime()) / MS_PER_MINUTE
  const isNowVisible = nowMinutes >= 0 && nowMinutes <= range.totalMinutes
  const style = {
    '--now-position': nowMinutes / range.totalMinutes,
    '--next-position': range.periodMinutes / range.totalMinutes
  } as CSSProperties

  return (
    <div className="timeline" style={style}>
      <div className="timeline-sticky">
        {controls}
        <TimelineAxis range={range} now={now} />
      </div>
      {groupByCategory(metas).map(({ category, metas: categoryMetas }) => (
        <section
          key={category}
          className="timeline-category"
          style={{ '--hue': CATEGORY_HUES[category] ?? DEFAULT_HUE } as CSSProperties}
          aria-label={category}
        >
          <h2 className="timeline-category-title">{category}</h2>
          {categoryMetas.map((meta) => (
            <TimelineRow
              key={meta.id}
              meta={meta}
              range={range}
              now={now}
              lootedIds={lootedIds}
              isHidingLooted={isHidingLooted}
              remindedKeys={remindedKeys}
              onToggleReminder={onToggleReminder}
            />
          ))}
        </section>
      ))}
      <div className="timeline-next-period" aria-hidden="true" />
      {isNowVisible && <div className="timeline-now" aria-hidden="true" />}
    </div>
  )
}
