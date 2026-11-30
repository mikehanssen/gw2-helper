import { AccountList } from '@renderer/components/account-list.tsx'
import { AddAccountForm } from '@renderer/components/add-account-form.tsx'

export function AccountsPage() {
  return (
    <div className="page">
      <h1>Accounts</h1>
      <section>
        <h2>Saved accounts</h2>
        <AccountList canLogin={false} />
      </section>
      <section>
        <h2>Add or update an account</h2>
        <p className="muted">Adding a key for an account that is already saved replaces its stored key.</p>
        <AddAccountForm />
      </section>
    </div>
  )
}
