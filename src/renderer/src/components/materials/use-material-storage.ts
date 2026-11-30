import { useCallback, useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { MaterialStorage } from '@shared/materials.ts'

export type MaterialStorageStatus = 'loading' | 'ready' | 'error'

export interface MaterialStorageState {
  storage: MaterialStorage | null
  status: MaterialStorageStatus
  error: string | null
  refresh: () => void
}

/** Loads material storage when the page opens; `refresh` re-fetches it on demand. */
export function useMaterialStorage(accountId: string): MaterialStorageState {
  const [storage, setStorage] = useState<MaterialStorage | null>(null)
  const [status, setStatus] = useState<MaterialStorageStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const isLoadingRef = useRef(false)

  const load = useCallback(async () => {
    if (isLoadingRef.current) return
    isLoadingRef.current = true
    setStatus('loading')
    setError(null)
    try {
      setStorage(unwrap(await window.gwHelper.materials.getStorage(accountId)))
      setStatus('ready')
    } catch (caught) {
      // Keep showing the previous storage; the error explains why it may be out of date.
      setError(toErrorMessage(caught))
      setStatus('error')
    } finally {
      isLoadingRef.current = false
    }
  }, [accountId])

  useEffect(() => {
    void load()
  }, [load])

  const refresh = useCallback(() => void load(), [load])

  return { storage, status, error, refresh }
}
