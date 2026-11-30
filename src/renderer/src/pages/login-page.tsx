import { AccountList } from '@renderer/components/account-list.tsx'
import { AddAccountForm } from '@renderer/components/add-account-form.tsx'
import { useSession } from '@renderer/session/session-context.tsx'

export function LoginPage() {
  const { accounts, isLoading, loadError, login } = useSession()

  return (
    <div className="login-page">
      <div className="login-panel">
        <h1>GW Helper</h1>
        <p className="muted">Sign in with a Guild Wars 2 account.</p>

        {loadError && (
          <p className="error" role="alert">
            Could not load saved accounts: {loadError}
          </p>
        )}

        {!isLoading && accounts.length > 0 && (
          <section>
            <h2>Saved accounts</h2>
            <AccountList canLogin />
          </section>
        )}

        <section>
          <h2>Add an account</h2>
          {/* A newly added key was just verified, so log straight in. */}
          <AddAccountForm onAdded={(account) => login(account.id)} />
        </section>
      </div>
    </div>
  )
}
