import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { EventTimeline } from '@renderer/components/event-timers/event-timeline.tsx'
import type { TimelineWindow } from '@renderer/components/event-timers/event-timeline.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { useNow } from '@renderer/lib/use-now.ts'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'

/** The now line moves per minute, so a quarter-minute refresh keeps it at most 15 s behind. */
const REFRESH_MS = 15_000
/** Same view as the wiki: two hours from the last full hour, plus a 15-minute peek at the next period. */
const PERIOD_MINUTES = 120
const PREVIEW_MINUTES = 15
const MS_PER_MINUTE = 60_000

function timelineWindow(now: Date, periodOffset: number): TimelineWindow {
  const start = new Date(now)
  start.setMinutes(0, 0, 0)
  return {
    start: new Date(start.getTime() + periodOffset * PERIOD_MINUTES * MS_PER_MINUTE),
    periodMinutes: PERIOD_MINUTES,
    totalMinutes: PERIOD_MINUTES + PREVIEW_MINUTES
  }
}

function utcOffsetLabel(now: Date): string {
  const offsetHours = -now.getTimezoneOffset() / 60
  if (offsetHours === 0) return 'UTC'
  return `UTC${offsetHours > 0 ? '+' : ''}${offsetHours}`
}

export function EventTimersPage() {
  const now = useNow(REFRESH_MS)
  const [periodOffset, setPeriodOffset] = useState(0)
  const range = timelineWindow(now, periodOffset)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">World bosses</h1>
          <p className="muted">
            World bosses and map metas in your local time ({utcOffsetLabel(now)}), from the{' '}
            <WikiLink path="Event_timers">wiki event timer</WikiLink>. Click a waypoint code to copy it.
          </p>
        </div>
        <div className="timeline-period-nav" role="group" aria-label="Time period">
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setPeriodOffset((offset) => offset - 1)}
          >
            <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
            Earlier
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setPeriodOffset(0)}
            disabled={periodOffset === 0}
          >
            Now
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setPeriodOffset((offset) => offset + 1)}
          >
            Later
            <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </header>

      <EventTimeline metas={EVENT_METAS} range={range} now={now} />
    </div>
  )
}
