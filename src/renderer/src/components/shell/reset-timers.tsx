import { useNow } from '@renderer/lib/use-now.ts'
import { countdown } from '@renderer/lib/format.ts'
import { nextDailyReset, nextWeeklyReset } from '@shared/legendary/eta/reset.ts'

/** Daily reset 00:00 UTC, weekly Monday 07:30 UTC, shown in local time. */
export function ResetTimers() {
  const now = useNow()
  const weekly = nextWeeklyReset(now)
  const weeklyLabel = weekly.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <span className="reset-timers">
      Daily reset in <strong>{countdown(nextDailyReset(now), now)}</strong> · Weekly {weeklyLabel}
    </span>
  )
}
