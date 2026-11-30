import { useState } from 'react'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'

interface AccountListProps {
  /** Show a "Log in" action on each account (login screen) instead of only "Remove". */
  canLogin: boolean
}

function formatLastUsed(lastUsedAt: string | null): string {
  return lastUsedAt ? `Last used ${new Date(lastUsedAt).toLocaleString()}` : 'Never used'
}

export function AccountList({ canLogin }: Readonly<AccountListProps>) {
  const { accounts, activeAccount, login, removeAccount } = useSession()
  const [pendingAccountId, setPendingAccountId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function runForAccount(accountId: string, action: (id: string) => Promise<void>) {
    setPendingAccountId(accountId)
    setError(null)
    try {
      await action(accountId)
    } catch (actionError) {
      setError(toErrorMessage(actionError))
    } finally {
      setPendingAccountId(null)
    }
  }

  function confirmRemove(accountId: string, accountName: string) {
    if (window.confirm(`Remove ${accountName} and its stored API key?`)) {
      void runForAccount(accountId, removeAccount)
    }
  }

  if (accounts.length === 0) {
    return <p className="muted">No accounts added yet.</p>
  }

  return (
    <div className="account-list">
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {accounts.map((account) => {
        const isPending = pendingAccountId === account.id
        return (
          <div key={account.id} className="account-card">
            <div>
              <div className="account-card-name">
                {account.name}
                {activeAccount?.id === account.id && <span className="badge">Active</span>}
              </div>
              <div className="muted">
                Key “{account.tokenName}” · {formatLastUsed(account.lastUsedAt)}
              </div>
            </div>
            <div className="account-card-actions">
              {canLogin && (
                <button
                  type="button"
                  className="button button--primary"
                  disabled={pendingAccountId !== null}
                  onClick={() => void runForAccount(account.id, login)}
                >
                  {isPending ? 'Verifying…' : 'Log in'}
                </button>
              )}
              <button
                type="button"
                className="button button--danger"
                disabled={pendingAccountId !== null}
                onClick={() => confirmRemove(account.id, account.name)}
              >
                Remove
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
