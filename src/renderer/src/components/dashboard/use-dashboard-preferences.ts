import { useCallback, useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { DEFAULT_DASHBOARD_PREFERENCES, isWidgetVisible, withWidgetVisibility } from '@shared/dashboard.ts'
import type { DashboardPreferences, DashboardWidgetId } from '@shared/dashboard.ts'

export interface DashboardPreferencesState {
  /** False until the saved preferences arrive, so hidden widgets don't flash in and out. */
  isLoaded: boolean
  error: string | null
  isVisible: (widgetId: DashboardWidgetId) => boolean
  setVisible: (widgetId: DashboardWidgetId, isVisible: boolean) => void
}

interface LoadedPreferences {
  accountId: string
  preferences: DashboardPreferences
}

/** Per-account widget visibility; changes apply immediately and roll back if saving fails. */
export function useDashboardPreferences(accountId: string): DashboardPreferencesState {
  // Tagged with its account so a switch never shows the previous account's choices.
  const [loaded, setLoaded] = useState<LoadedPreferences | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isLoaded = loaded?.accountId === accountId
  const preferences = isLoaded ? loaded.preferences : DEFAULT_DASHBOARD_PREFERENCES
  const preferencesRef = useRef(preferences)
  preferencesRef.current = preferences
  const accountIdRef = useRef(accountId)
  accountIdRef.current = accountId

  useEffect(() => {
    if (!accountId) return
    let isCurrent = true
    window.gwHelper.dashboard
      .getPreferences(accountId)
      .then((result) => {
        if (!isCurrent) return
        setLoaded({ accountId, preferences: unwrap(result) })
        setError(null)
      })
      .catch((caught: unknown) => {
        if (!isCurrent) return
        // Fall back to showing everything rather than an empty dashboard.
        setLoaded({ accountId, preferences: DEFAULT_DASHBOARD_PREFERENCES })
        setError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [accountId])

  const setVisible = useCallback(
    (widgetId: DashboardWidgetId, isVisible: boolean) => {
      const previous = preferencesRef.current
      setLoaded({ accountId, preferences: withWidgetVisibility(previous, widgetId, isVisible) })
      setError(null)
      window.gwHelper.dashboard
        .setWidgetVisible({ accountId, widgetId, isVisible })
        .then((result) => {
          if (accountIdRef.current === accountId) setLoaded({ accountId, preferences: unwrap(result) })
        })
        .catch((caught: unknown) => {
          if (accountIdRef.current !== accountId) return
          setLoaded({ accountId, preferences: previous })
          setError(toErrorMessage(caught))
        })
    },
    [accountId]
  )

  const isVisible = useCallback((widgetId: DashboardWidgetId) => isWidgetVisible(preferences, widgetId), [preferences])

  return { isLoaded, error, isVisible, setVisible }
}
