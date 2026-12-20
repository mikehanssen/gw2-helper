import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { readStoredValuationMode, storeValuationMode } from '@renderer/wallet-session/valuation-mode.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { ValuationMode } from '@shared/loot-value.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import type { WalletSession, WalletSessionState } from '@shared/wallet-session.ts'

interface WalletSessionContextValue {
  state: WalletSessionState
  /** True while a start, stop, discard or remove is in flight. */
  isBusy: boolean
  error: string | null
  start: () => Promise<void>
  /** Resolves with the stored session, or null when stopping failed. */
  stop: () => Promise<WalletSession | null>
  discard: () => Promise<void>
  remove: (sessionId: string) => Promise<void>
  /** Reads the stored sessions again, e.g. after an import added some. */
  reload: () => void
  /** How looted items are priced in every session view; remembered across launches. */
  valuationMode: ValuationMode
  setValuationMode: (mode: ValuationMode) => void
}

const WalletSessionContext = createContext<WalletSessionContextValue | null>(null)

/** The account's play-session wallet tracker, shared by the top bar and the wallet page. */
export function WalletSessionProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const [state, setState] = useState<WalletSessionState>(EMPTY_WALLET_SESSION_STATE)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [valuationMode, setStoredValuationMode] = useState<ValuationMode>(readStoredValuationMode)

  // Bumped by `reload`, so the effect below reads the sessions again for the same account.
  const [loadCount, setLoadCount] = useState(0)

  useEffect(() => {
    let isCurrent = true
    window.gwHelper.wallet
      .getSessions(accountId)
      .then((result) => {
        if (isCurrent) setState(unwrap(result))
      })
      .catch((caught: unknown) => {
        if (isCurrent) setError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [accountId, loadCount])

  const reload = useCallback(() => {
    setLoadCount((count) => count + 1)
  }, [])

  const run = useCallback(async (action: () => Promise<IpcResult<WalletSessionState>>) => {
    setIsBusy(true)
    setError(null)
    try {
      const next = unwrap(await action())
      setState(next)
      return next
    } catch (caught) {
      setError(toErrorMessage(caught))
      return null
    } finally {
      setIsBusy(false)
    }
  }, [])

  const start = useCallback(async () => {
    await run(() => window.gwHelper.wallet.startSession(accountId))
  }, [accountId, run])

  const stop = useCallback(async () => {
    const next = await run(() => window.gwHelper.wallet.stopSession(accountId))
    return next?.history[0] ?? null
  }, [accountId, run])

  const discard = useCallback(async () => {
    await run(() => window.gwHelper.wallet.discardSession(accountId))
  }, [accountId, run])

  const remove = useCallback(
    async (sessionId: string) => {
      await run(() => window.gwHelper.wallet.removeSession({ accountId, sessionId }))
    },
    [accountId, run]
  )

  const setValuationMode = useCallback((mode: ValuationMode) => {
    storeValuationMode(mode)
    setStoredValuationMode(mode)
  }, [])

  const value = useMemo(
    () => ({ state, isBusy, error, start, stop, discard, remove, reload, valuationMode, setValuationMode }),
    [state, isBusy, error, start, stop, discard, remove, reload, valuationMode, setValuationMode]
  )
  return <WalletSessionContext value={value}>{children}</WalletSessionContext>
}

export function useWalletSession(): WalletSessionContextValue {
  const context = useContext(WalletSessionContext)
  if (!context) throw new Error('useWalletSession must be used inside <WalletSessionProvider>')
  return context
}
