import { AddAccountForm } from '@renderer/components/account/add-account-form.tsx'
import { AppearanceTab } from '@renderer/components/settings/appearance-tab.tsx'
import { ArcdpsTab } from '@renderer/components/settings/arcdps-tab.tsx'
import { AccountSettingsCard } from '@renderer/components/settings/account-settings-card.tsx'
import { GoalsTab } from '@renderer/components/settings/goals-tab.tsx'
import { PlaySessionsTab } from '@renderer/components/settings/play-sessions-tab.tsx'
import { RemindersTab } from '@renderer/components/settings/reminders-tab.tsx'
import { UpdatesTab } from '@renderer/components/settings/updates-tab.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { SettingsTab } from '@renderer/navigation/routes.ts'
import { useSession } from '@renderer/session/session-context.tsx'

const TABS: readonly { id: SettingsTab; label: string }[] = [
  { id: 'accounts', label: 'Accounts' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'goals', label: 'Goals' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'sessions', label: 'Play sessions' },
  { id: 'arcdps', label: 'arcdps' },
  { id: 'updates', label: 'Updates' }
]

function TabContent({ tab }: Readonly<{ tab: SettingsTab }>) {
  if (tab === 'accounts') return <AccountsTab />
  if (tab === 'appearance') return <AppearanceTab />
  if (tab === 'goals') return <GoalsTab />
  if (tab === 'reminders') return <RemindersTab />
  if (tab === 'sessions') return <PlaySessionsTab />
  if (tab === 'arcdps') return <ArcdpsTab />
  return <UpdatesTab />
}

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
        <TabContent tab={tab} />
      </div>
    </div>
  )
}
