import { Timer } from 'lucide-react'
import { formatClockTime, shortCountdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import { nextWorldBoss } from '@shared/event-timers/event-schedule.ts'

const REFRESH_MS = 15_000

/** The next world boss spawn; opens the event timers page. */
export function NextWorldBoss() {
  const { navigate } = useNavigation()
  const now = useNow(REFRESH_MS)
  const next = nextWorldBoss(EVENT_METAS, now)
  if (!next) return null

  return (
    <button
      type="button"
      className="next-boss"
      onClick={() => navigate({ name: 'event-timers' })}
      title={`${next.segment.name} at ${formatClockTime(next.start)}. Open world boss timers`}
    >
      <Timer size={14} strokeWidth={2} aria-hidden="true" />
      Next boss <strong>{next.segment.name}</strong> in {shortCountdown(next.start, now)}
    </button>
  )
}
