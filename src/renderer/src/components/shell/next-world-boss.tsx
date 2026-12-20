import { Timer } from 'lucide-react'
import { formatClockTime, shortCountdown } from '@renderer/lib/format.ts'
import { useCopyToClipboard } from '@renderer/lib/use-copy-to-clipboard.ts'
import { useEventLoot } from '@renderer/event-timers/event-loot-context.tsx'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import { isSegmentLooted } from '@shared/event-timers/event-loot.ts'
import { nextWorldBoss, upcomingWorldBosses } from '@shared/event-timers/event-schedule.ts'
import type { EventOccurrence } from '@shared/event-timers/event-schedule.ts'

const REFRESH_MS = 15_000
const POPOVER_ID = 'upcoming-world-bosses'
/** A boss spawns every 15 minutes, so three hours is a dozen rows: enough to plan with, short enough to scan. */
const UPCOMING_WINDOW_MINUTES = 180

function WaypointCode({ code, name }: Readonly<{ code: string; name: string }>) {
  const { copyState, copy } = useCopyToClipboard()
  return (
    <button
      type="button"
      className="upcoming-boss-code"
      onClick={() => copy(code)}
      aria-label={`Copy waypoint for ${name}`}
    >
      {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : code}
    </button>
  )
}

function UpcomingBossRow({ occurrence, now }: Readonly<{ occurrence: EventOccurrence; now: Date }>) {
  const { segment, start } = occurrence
  return (
    <li className="upcoming-boss">
      <span className="upcoming-boss-time">{formatClockTime(start)}</span>
      <span className="upcoming-boss-name">{segment.name}</span>
      <span className="upcoming-boss-countdown">in {shortCountdown(start, now)}</span>
      {segment.chatLink && <WaypointCode code={segment.chatLink} name={segment.name} />}
    </li>
  )
}

/** The next world boss spawn; opens a list of the bosses coming up, with a link to the event timers page. */
export function NextWorldBoss() {
  const { navigate } = useNavigation()
  const now = useNow(REFRESH_MS)
  const { lootedIds, isHidingLooted } = useEventLoot()
  const isIncluded = (occurrence: Readonly<EventOccurrence>) =>
    !(isHidingLooted && isSegmentLooted(occurrence.segment, lootedIds))
  const next = nextWorldBoss(EVENT_METAS, now, isIncluded)
  if (!next) return null
  const upcoming = upcomingWorldBosses(EVENT_METAS, now, UPCOMING_WINDOW_MINUTES, isIncluded)

  function openTimers() {
    document.getElementById(POPOVER_ID)?.hidePopover()
    navigate({ name: 'event-timers' })
  }

  return (
    <>
      <button
        type="button"
        className="next-boss"
        popoverTarget={POPOVER_ID}
        title={`${next.segment.name} at ${formatClockTime(next.start)}. Show upcoming world bosses`}
      >
        <Timer size={14} strokeWidth={2} aria-hidden="true" />
        Next boss <strong>{next.segment.name}</strong> in {shortCountdown(next.start, now)}
      </button>
      <div id={POPOVER_ID} popover="auto" className="card upcoming-bosses" aria-labelledby={`${POPOVER_ID}-title`}>
        <h2 id={`${POPOVER_ID}-title`} className="section-label">
          Upcoming world bosses
        </h2>
        {upcoming.length > 0 ? (
          <ol className="upcoming-boss-list">
            {upcoming.map((occurrence) => (
              <UpcomingBossRow
                key={`${occurrence.meta.id}-${occurrence.start.getTime()}`}
                occurrence={occurrence}
                now={now}
              />
            ))}
          </ol>
        ) : (
          <p className="muted">No world bosses in the next {UPCOMING_WINDOW_MINUTES / 60} hours.</p>
        )}
        <button type="button" className="btn btn--secondary btn--small upcoming-bosses-open" onClick={openTimers}>
          Open world boss timers
        </button>
      </div>
    </>
  )
}
