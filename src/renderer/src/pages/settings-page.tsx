import { AddAccountForm } from '@renderer/components/account/add-account-form.tsx'
import { AccountSettingsCard } from '@renderer/components/settings/account-settings-card.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { SettingsTab } from '@renderer/navigation/routes.ts'
import { useSession } from '@renderer/session/session-context.tsx'

const TABS: readonly { id: SettingsTab; label: string }[] = [
  { id: 'accounts', label: 'Accounts' },
  { id: 'sync', label: 'Sync' },
  { id: 'appearance', label: 'Appearance' }
]

function AccountsTab() {
  const { accounts, login } = useSession()
  return (
    <>
      <section aria-labelledby="saved-accounts" className="settings-section">
        <h2 id="saved-accounts" className="section-label">
          Saved accounts
        </h2>
        {accounts.map((account) => (
          <AccountSettingsCard key={account.id} account={account} />
        ))}
      </section>
      <section aria-labelledby="add-account" className="settings-section">
        <h2 id="add-account" className="section-label">
          Add an account
        </h2>
        <div className="card card--padded">
          {/* A freshly added key was just verified, so make it the active account. */}
          <AddAccountForm onAdded={(account) => login(account.id)} />
        </div>
      </section>
    </>
  )
}

export function SettingsPage({ tab }: Readonly<{ tab: SettingsTab }>) {
  const { navigate } = useNavigation()

  return (
    <div className="page page--narrow">
      <header className="settings-header">
        <h1 className="page-title">Settings</h1>
        <div role="tablist" aria-label="Settings" className="tabs">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`settings-tab-${entry.id}`}
              aria-selected={entry.id === tab}
              aria-controls="settings-panel"
              className="tab"
              onClick={() => navigate({ name: 'settings', tab: entry.id })}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </header>
      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${tab}`} className="settings-panel">
        {tab === 'accounts' ? <AccountsTab /> : <p className="muted">Coming soon.</p>}
      </div>
    </div>
  )
}
