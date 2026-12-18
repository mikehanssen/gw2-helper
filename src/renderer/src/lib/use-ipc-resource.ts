import { useCallback, useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { IpcResult } from '@shared/ipc.ts'

/** File-watcher pushes arrive in bursts while arcdps writes a log; one reload per burst is enough. */
const PUSH_DEBOUNCE_MS = 400

export interface IpcResourceState<T> {
  data: T | null
  isLoading: boolean
  /** The last failed load. */
  error: string | null
  /** The last failed action, cleared by the next one. */
  actionError: string | null
  isBusy: boolean
  reload: () => void
  /** Runs an action whose answer replaces the data (e.g. a setter returning the new status). */
  run: (action: () => Promise<IpcResult<T>>) => Promise<void>
}

/**
 * App-wide (not per account) data from the main process. `fetcher` and `subscribe` must be stable
 * (module-level) so the hook doesn't reload on every render.
 */
export function useIpcResource<T>(
  fetcher: () => Promise<IpcResult<T>>,
  subscribe?: (listener: () => void) => () => void
): IpcResourceState<T> {
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyCount, setBusyCount] = useState(0)
  /**
   * Bumped by every load and every finished action. A load only applies its answer if nothing newer
   * happened meanwhile; an action's answer always applies, since it reflects the write it just made.
   */
  const requestIdRef = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    try {
      const next = unwrap(await fetcher())
      if (requestId === requestIdRef.current) {
        setData(next)
        setError(null)
      }
    } catch (caught) {
      if (requestId === requestIdRef.current) setError(toErrorMessage(caught))
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false)
    }
  }, [fetcher])

  useEffect(
    function loadAndFollowMainProcess() {
      void load()
      if (!subscribe) return
      let timer: number | undefined
      const unsubscribe = subscribe(() => {
        window.clearTimeout(timer)
        timer = window.setTimeout(() => void load(), PUSH_DEBOUNCE_MS)
      })
      return () => {
        window.clearTimeout(timer)
        unsubscribe()
      }
    },
    [load, subscribe]
  )

  const run = useCallback(async (action: () => Promise<IpcResult<T>>) => {
    setActionError(null)
    setBusyCount((count) => count + 1)
    try {
      const next = unwrap(await action())
      requestIdRef.current += 1
      setData(next)
      setIsLoading(false)
    } catch (caught) {
      setActionError(toErrorMessage(caught))
    } finally {
      setBusyCount((count) => count - 1)
    }
  }, [])

  const reload = useCallback(() => void load(), [load])
  return { data, isLoading, error, actionError, isBusy: busyCount > 0, reload, run }
}
