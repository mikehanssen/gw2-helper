import { useState } from 'react'
import { Gem } from 'lucide-react'
import { AddAccountForm } from '@renderer/components/account/add-account-form.tsx'
import { RemoveAccountButton } from '@renderer/components/account/remove-account-button.tsx'
import { initials } from '@renderer/lib/account-format.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'

export function LoginPage() {
  const { accounts, isLoading, loadError, restoreError, login } = useSession()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin(accountId: string) {
    setPendingId(accountId)
    setError(null)
    try {
      // Every login re-verifies the stored key with the GW2 API.
      await login(accountId)
    } catch (caught) {
      setError(toErrorMessage(caught))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="login-page">
      <div className="card login-panel">
        <div className="login-brand">
          <span className="sidebar-logo" aria-hidden="true">
            <Gem size={16} strokeWidth={2} />
          </span>
          <h1 className="page-title">GW Helper</h1>
        </div>
        <p className="muted">Sign in with a Guild Wars 2 account.</p>

        {loadError && (
          <p className="error-text" role="alert">
            Could not load saved accounts: {loadError}
          </p>
        )}
        {(error ?? restoreError) && (
          <p className="error-text" role="alert">
            {error ?? `Could not reopen your last account: ${restoreError}`}
          </p>
        )}

        {!isLoading && accounts.length > 0 && (
          <section aria-labelledby="login-saved" className="login-section">
            <h2 id="login-saved" className="section-label">
              Saved accounts
            </h2>
            {accounts.map((account) => (
              <div key={account.id} className="login-account">
                <span className="avatar" aria-hidden="true">
                  {initials(account.name)}
                </span>
                <div className="login-account-text">
                  <div className="login-account-name">{account.name}</div>
                  <div className="muted small">Key “{account.tokenName}”</div>
                </div>
                <RemoveAccountButton account={account} onError={setError} />
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={pendingId !== null}
                  onClick={() => void handleLogin(account.id)}
                >
                  {pendingId === account.id ? 'Verifying…' : 'Log in'}
                </button>
              </div>
            ))}
          </section>
        )}

        <section aria-labelledby="login-add" className="login-section">
          <h2 id="login-add" className="section-label">
            Add an account
          </h2>
          {/* A newly added key was just verified, so log straight in. */}
          <AddAccountForm onAdded={(account) => login(account.id)} />
        </section>
      </div>
    </div>
  )
}
