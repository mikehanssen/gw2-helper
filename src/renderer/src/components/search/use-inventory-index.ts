import { useCallback, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { isInventoryStale } from '@shared/inventory.ts'
import type { InventoryIndex } from '@shared/inventory.ts'

export type InventoryStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface InventoryIndexState {
  index: InventoryIndex | null
  status: InventoryStatus
  error: string | null
  /** Called on every search: reloads only when the cached index is 15+ minutes old (the main process decides). */
  ensureFresh: () => void
  refresh: () => void
}

export function useInventoryIndex(accountId: string): InventoryIndexState {
  const [index, setIndex] = useState<InventoryIndex | null>(null)
  const [status, setStatus] = useState<InventoryStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const isLoadingRef = useRef(false)

  const load = useCallback(
    async (force: boolean) => {
      if (isLoadingRef.current) return
      isLoadingRef.current = true
      setStatus('loading')
      setError(null)
      try {
        setIndex(unwrap(await window.gwHelper.inventory.getIndex({ accountId, force })))
        setStatus('ready')
      } catch (caught) {
        // Keep showing the previous index; the error explains why it may be out of date.
        setError(toErrorMessage(caught))
        setStatus('error')
      } finally {
        isLoadingRef.current = false
      }
    },
    [accountId]
  )

  const ensureFresh = useCallback(() => {
    if (index && !isInventoryStale(index.fetchedAt, new Date())) return
    void load(false)
  }, [index, load])

  const refresh = useCallback(() => void load(true), [load])

  return { index, status, error, ensureFresh, refresh }
}
