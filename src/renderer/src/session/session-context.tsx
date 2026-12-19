import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  clearRememberedAccountId,
  readRememberedAccountId,
  storeRememberedAccountId
} from '@renderer/session/remembered-account.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { AccountSession, AccountSummary } from '@shared/account.ts'

/** While offline, keep re-verifying at the same pace as data polling. */
const OFFLINE_RETRY_MS = 5 * 60 * 1000

interface SessionContextValue {
  accounts: AccountSummary[]
  activeAccount: AccountSummary | null
  isLoading: boolean
  loadError: string | null
  /** Why the remembered account could not be reopened at launch, shown on the login page. */
  restoreError: string | null
  /** The GW2 API was unreachable at login, so screens show saved data only. */
  isOffline: boolean
  /** Bumped when an offline session reconnects, so loaded data refreshes at once. */
  connectionEpoch: number
  /** Re-verifies the active account; resolves once the attempt is done, online or not. */
  retryConnection: () => Promise<void>
  addAccount: (apiKey: string) => Promise<AccountSummary>
  removeAccount: (accountId: string) => Promise<void>
  login: (accountId: string) => Promise<void>
  logout: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

function upsert(accounts: readonly AccountSummary[], account: AccountSummary): AccountSummary[] {
  const exists = accounts.some((existing) => existing.id === account.id)
  return exists
    ? accounts.map((existing) => (existing.id === account.id ? account : existing))
    : [...accounts, account]
}

export function SessionProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [accounts, setAccounts] = useState<AccountSummary[]>([])
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [connectionEpoch, setConnectionEpoch] = useState(0)
  /** Read inside callbacks without making them change identity, which would re-run the restore effect. */
  const isOfflineRef = useRef(false)

  const applySession = useCallback(({ account, isOffline: isSessionOffline }: AccountSession) => {
    // Replace rather than upsert: if the account was removed meanwhile, activeAccount resolves to null.
    setAccounts((current) => current.map((existing) => (existing.id === account.id ? account : existing)))
    setActiveAccountId(account.id)
    if (isOfflineRef.current && !isSessionOffline) setConnectionEpoch((epoch) => epoch + 1)
    isOfflineRef.current = isSessionOffline
    setIsOffline(isSessionOffline)
  }, [])

  useEffect(() => {
    const restore = async () => {
      const loaded = unwrap(await window.gwHelper.accounts.list())
      setAccounts(loaded)
      const rememberedId = readRememberedAccountId()
      if (rememberedId === null) return
      if (!loaded.some((account) => account.id === rememberedId)) {
        clearRememberedAccountId()
        return
      }
      try {
        // Main answers offline instead of failing when the API is unreachable, so an error here means the key itself.
        applySession(unwrap(await window.gwHelper.accounts.login(rememberedId)))
      } catch (caught) {
        // The key may have been revoked since last launch; fall back to the login page.
        clearRememberedAccountId()
        setRestoreError(toErrorMessage(caught))
      }
    }
    restore()
      .catch((error: unknown) => setLoadError(toErrorMessage(error)))
      .finally(() => setIsLoading(false))
  }, [applySession])

  const addAccount = useCallback(async (apiKey: string) => {
    const account = unwrap(await window.gwHelper.accounts.add(apiKey))
    setAccounts((current) => upsert(current, account))
    return account
  }, [])

  const removeAccount = useCallback(async (accountId: string) => {
    unwrap(await window.gwHelper.accounts.remove(accountId))
    setAccounts((current) => current.filter((account) => account.id !== accountId))
    setActiveAccountId((current) => (current === accountId ? null : current))
    if (readRememberedAccountId() === accountId) clearRememberedAccountId()
  }, [])

  const login = useCallback(
    async (accountId: string) => {
      const session = unwrap(await window.gwHelper.accounts.login(accountId))
      applySession(session)
      setRestoreError(null)
      storeRememberedAccountId(session.account.id)
    },
    [applySession]
  )

  const logout = useCallback(() => {
    setActiveAccountId(null)
    isOfflineRef.current = false
    setIsOffline(false)
    clearRememberedAccountId()
  }, [])

  const retryConnection = useCallback(async () => {
    if (activeAccountId === null) return
    try {
      applySession(unwrap(await window.gwHelper.accounts.login(activeAccountId)))
    } catch {
      // Still unreachable or the key was revoked meanwhile: stay offline on saved data until the next attempt.
    }
  }, [activeAccountId, applySession])

  useEffect(() => {
    if (!isOffline) return
    const timer = window.setInterval(() => void retryConnection(), OFFLINE_RETRY_MS)
    return () => window.clearInterval(timer)
  }, [isOffline, retryConnection])

  const value = useMemo<SessionContextValue>(
    () => ({
      accounts,
      activeAccount: accounts.find((account) => account.id === activeAccountId) ?? null,
      isLoading,
      loadError,
      restoreError,
      isOffline,
      connectionEpoch,
      retryConnection,
      addAccount,
      removeAccount,
      login,
      logout
    }),
    [
      accounts,
      activeAccountId,
      isLoading,
      loadError,
      restoreError,
      isOffline,
      connectionEpoch,
      retryConnection,
      addAccount,
      removeAccount,
      login,
      logout
    ]
  )

  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside <SessionProvider>')
  return context
}
