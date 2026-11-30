import { useNow } from '@renderer/lib/use-now.ts'
import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'

function nextDailyReset(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
}

function countdown(target: Date, now: Date): string {
  const minutes = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 60_000))
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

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
