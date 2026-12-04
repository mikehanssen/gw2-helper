import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  clearRememberedAccountId,
  readRememberedAccountId,
  storeRememberedAccountId
} from '@renderer/session/remembered-account.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { AccountSummary } from '@shared/account.ts'

interface SessionContextValue {
  accounts: AccountSummary[]
  activeAccount: AccountSummary | null
  isLoading: boolean
  loadError: string | null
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
        const account = unwrap(await window.gwHelper.accounts.login(rememberedId))
        setAccounts((current) => current.map((existing) => (existing.id === account.id ? account : existing)))
        setActiveAccountId(account.id)
      } catch {
        // The key may have been revoked since last launch; fall back to the login page.
        clearRememberedAccountId()
      }
    }
    restore()
      .catch((error: unknown) => setLoadError(toErrorMessage(error)))
      .finally(() => setIsLoading(false))
  }, [])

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

  const login = useCallback(async (accountId: string) => {
    const account = unwrap(await window.gwHelper.accounts.login(accountId))
    // Replace rather than upsert: if the account was removed meanwhile, activeAccount resolves to null.
    setAccounts((current) => current.map((existing) => (existing.id === account.id ? account : existing)))
    setActiveAccountId(account.id)
    storeRememberedAccountId(account.id)
  }, [])

  const logout = useCallback(() => {
    setActiveAccountId(null)
    clearRememberedAccountId()
  }, [])

  const value = useMemo<SessionContextValue>(
    () => ({
      accounts,
      activeAccount: accounts.find((account) => account.id === activeAccountId) ?? null,
      isLoading,
      loadError,
      addAccount,
      removeAccount,
      login,
      logout
    }),
    [accounts, activeAccountId, isLoading, loadError, addAccount, removeAccount, login, logout]
  )

  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside <SessionProvider>')
  return context
}
