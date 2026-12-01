import { useCallback, useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { LegendaryArmory } from '@shared/legendary-armory.ts'

export type LegendaryArmoryStatus = 'loading' | 'ready' | 'error'

export interface LegendaryArmoryState {
  armory: LegendaryArmory | null
  status: LegendaryArmoryStatus
  error: string | null
  refresh: () => void
}

/** Loads the Legendary Armory when the page opens; `refresh` re-fetches it on demand. */
export function useLegendaryArmory(accountId: string): LegendaryArmoryState {
  const [armory, setArmory] = useState<LegendaryArmory | null>(null)
  const [status, setStatus] = useState<LegendaryArmoryStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const isLoadingRef = useRef(false)

  const load = useCallback(async () => {
    if (isLoadingRef.current) return
    isLoadingRef.current = true
    setStatus('loading')
    setError(null)
    try {
      setArmory(unwrap(await window.gwHelper.legendaryArmory.get(accountId)))
      setStatus('ready')
    } catch (caught) {
      // Keep showing the previous armory; the error explains why it may be out of date.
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

  return { armory, status, error, refresh }
}
