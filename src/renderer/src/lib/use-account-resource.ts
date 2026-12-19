import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { IpcResult } from '@shared/ipc.ts'

/** Matches the main-process cache TTL, so most polls are served from cache without an API call. */
const POLL_INTERVAL_MS = 5 * 60 * 1000

export interface AccountResourceState<T> {
  data: T | null
  isLoading: boolean
  error: string | null
  refresh: () => void
}

/** Must be a stable (module-level) function so the hook doesn't refetch on every render. */
export type AccountResourceFetcher<T> = (input: { accountId: string; force: boolean }) => Promise<IpcResult<T>>

/** Loads per-account data only while `isEnabled` (so hidden widgets cost no API calls) and polls while mounted. */
export function useAccountResource<T>(
  accountId: string,
  isEnabled: boolean,
  fetcher: AccountResourceFetcher<T>
): AccountResourceState<T> {
  // Tagged with its account so a switch shows loading instead of the previous account's data.
  const [loaded, setLoaded] = useState<{ accountId: string; data: T } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Only the latest request may update state, so a slow answer for another account is dropped. */
  const requestIdRef = useRef(0)
  const { connectionEpoch } = useSession()

  const load = useCallback(
    async (force: boolean) => {
      const requestId = ++requestIdRef.current
      setIsLoading(true)
      setError(null)
      try {
        const data = unwrap(await fetcher({ accountId, force }))
        if (requestId === requestIdRef.current) setLoaded({ accountId, data })
      } catch (caught) {
        // Keep showing the previous data; the error explains why it may be out of date.
        if (requestId === requestIdRef.current) setError(toErrorMessage(caught))
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false)
      }
    },
    [accountId, fetcher]
  )

  useEffect(() => {
    if (!isEnabled || !accountId) return
    void load(false)
    // Pages stay open while playing, so keep data current without a manual refresh.
    const timer = window.setInterval(() => void load(false), POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
    // connectionEpoch: reload as soon as an offline session reconnects.
  }, [isEnabled, accountId, load, connectionEpoch])

  const refresh = useCallback(() => void load(true), [load])
  const data = loaded?.accountId === accountId ? loaded.data : null

  return { data, isLoading, error, refresh }
}
