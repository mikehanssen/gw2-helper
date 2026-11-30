import { useEffect, useState } from 'react'

const MINUTE_MS = 60_000

/** Current time, refreshed on an interval so relative labels ("2 min ago") stay current. */
export function useNow(intervalMs = MINUTE_MS): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}
