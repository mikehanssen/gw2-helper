import { Sidebar } from '@renderer/components/shell/sidebar.tsx'
import { TopBar } from '@renderer/components/shell/top-bar.tsx'
import { WikiPanel } from '@renderer/components/wiki/wiki-panel.tsx'
import { NavigationProvider, useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { GoalPage } from '@renderer/pages/goal-page.tsx'
import { HomePage } from '@renderer/pages/home-page.tsx'
import { MaterialsPage } from '@renderer/pages/materials-page.tsx'
import { SettingsPage } from '@renderer/pages/settings-page.tsx'
import { WalletPage } from '@renderer/pages/wallet-page.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { SyncProvider } from '@renderer/sync/sync-context.tsx'
import { WikiProvider } from '@renderer/wiki/wiki-context.tsx'

function CurrentPage() {
  const { route } = useNavigation()
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'goal':
      // Keyed so per-goal UI state (open phases, selected chip) resets when switching sets.
      return <GoalPage key={route.setId} setId={route.setId} />
    case 'wallet':
      return <WalletPage />
    case 'materials':
      return <MaterialsPage />
    case 'settings':
      return <SettingsPage tab={route.tab} />
  }
}

export function AppShell() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null

  return (
    // Keyed by account so switching accounts starts a fresh sync and navigation state.
    <SyncProvider key={activeAccount.id} accountId={activeAccount.id}>
      <NavigationProvider>
        <WikiProvider>
          <div className="app-shell">
            <Sidebar />
            <main className="app-main">
              <TopBar />
              <CurrentPage />
            </main>
            <WikiPanel />
          </div>
        </WikiProvider>
      </NavigationProvider>
    </SyncProvider>
  )
}
