import { useCallback, useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { DEFAULT_TRACKED_ACHIEVEMENTS, MAX_TRACKED_ACHIEVEMENTS, withTracking } from '@shared/achievements.ts'
import type { TrackedAchievements } from '@shared/achievements.ts'

export interface TrackedAchievementsState {
  /** False until the saved list arrives, so the sidebar doesn't flash. */
  isLoaded: boolean
  trackedIds: readonly number[]
  error: string | null
  isTracked: (achievementId: number) => boolean
  /** False once the limit is reached; untracking is always possible. */
  canTrackMore: boolean
  setTracked: (achievementId: number, isTracked: boolean) => void
}

interface LoadedTracked {
  accountId: string
  tracked: TrackedAchievements
}

/** Per-account tracked achievements; changes apply immediately and roll back if saving fails. */
export function useTrackedAchievements(accountId: string): TrackedAchievementsState {
  // Tagged with its account so a switch never shows the previous account's list.
  const [loaded, setLoaded] = useState<LoadedTracked | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isLoaded = loaded?.accountId === accountId
  const tracked = isLoaded ? loaded.tracked : DEFAULT_TRACKED_ACHIEVEMENTS
  const trackedRef = useRef(tracked)
  trackedRef.current = tracked
  const accountIdRef = useRef(accountId)
  accountIdRef.current = accountId

  useEffect(() => {
    if (!accountId) return
    let isCurrent = true
    window.gwHelper.achievements
      .getTracked(accountId)
      .then((result) => {
        if (!isCurrent) return
        setLoaded({ accountId, tracked: unwrap(result) })
        setError(null)
      })
      .catch((caught: unknown) => {
        if (!isCurrent) return
        setLoaded({ accountId, tracked: DEFAULT_TRACKED_ACHIEVEMENTS })
        setError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [accountId])

  const setTracked = useCallback(
    (achievementId: number, isTracked: boolean) => {
      const previous = trackedRef.current
      setLoaded({ accountId, tracked: withTracking(previous, achievementId, isTracked) })
      setError(null)
      window.gwHelper.achievements
        .setTracked({ accountId, achievementId, isTracked })
        .then((result) => {
          if (accountIdRef.current === accountId) setLoaded({ accountId, tracked: unwrap(result) })
        })
        .catch((caught: unknown) => {
          if (accountIdRef.current !== accountId) return
          setLoaded({ accountId, tracked: previous })
          setError(toErrorMessage(caught))
        })
    },
    [accountId]
  )

  const isTracked = useCallback((achievementId: number) => tracked.trackedIds.includes(achievementId), [tracked])

  return {
    isLoaded,
    trackedIds: tracked.trackedIds,
    error,
    isTracked,
    canTrackMore: tracked.trackedIds.length < MAX_TRACKED_ACHIEVEMENTS,
    setTracked
  }
}
