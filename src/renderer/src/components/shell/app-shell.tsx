import { AchievementsProvider } from '@renderer/components/achievements/achievements-context.tsx'
import { CraftingCalculatorProvider } from '@renderer/components/crafting/crafting-context.tsx'
import { NotesProvider } from '@renderer/components/notes/notes-context.tsx'
import { Sidebar } from '@renderer/components/shell/sidebar.tsx'
import { OfflineBanner } from '@renderer/components/shell/offline-banner.tsx'
import { TopBar } from '@renderer/components/shell/top-bar.tsx'
import { WikiPanel } from '@renderer/components/wiki/wiki-panel.tsx'
import { EventLootProvider } from '@renderer/event-timers/event-loot-context.tsx'
import { EventReminderProvider } from '@renderer/event-timers/event-reminder-context.tsx'
import { NavigationProvider, useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { AchievementsPage } from '@renderer/pages/achievements-page.tsx'
import { BankPage } from '@renderer/pages/bank-page.tsx'
import { CharacterDetailPage } from '@renderer/pages/character-detail-page.tsx'
import { CharactersPage } from '@renderer/pages/characters-page.tsx'
import { CombatLogsPage } from '@renderer/pages/combat-logs-page.tsx'
import { CraftingCalculatorPage } from '@renderer/pages/crafting-calculator-page.tsx'
import { DragonResponseMissionsPage } from '@renderer/pages/dragon-response-missions-page.tsx'
import { EventTimersPage } from '@renderer/pages/event-timers-page.tsx'
import { GoalPage } from '@renderer/pages/goal-page.tsx'
import { HomePage } from '@renderer/pages/home-page.tsx'
import { KillproofPage } from '@renderer/pages/killproof-page.tsx'
import { LegendaryArmoryPage } from '@renderer/pages/legendary-armory-page.tsx'
import { LegendaryTrinketsPage } from '@renderer/pages/legendary-trinkets-page.tsx'
import { MasteryPointsPage } from '@renderer/pages/mastery-points-page.tsx'
import { MaterialsPage } from '@renderer/pages/materials-page.tsx'
import { MinisPage } from '@renderer/pages/minis-page.tsx'
import { PlaySessionsPage } from '@renderer/pages/play-sessions-page.tsx'
import { SettingsPage } from '@renderer/pages/settings-page.tsx'
import { UsefulLinksPage } from '@renderer/pages/useful-links-page.tsx'
import { WalletPage } from '@renderer/pages/wallet-page.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { SyncProvider } from '@renderer/sync/sync-context.tsx'
import { WalletSessionProvider } from '@renderer/wallet-session/wallet-session-context.tsx'
import { WikiProvider } from '@renderer/wiki/wiki-context.tsx'

function CurrentPage() {
  const { route } = useNavigation()
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'event-timers':
      return <EventTimersPage />
    case 'goal':
      // Keyed so per-goal UI state (open phases, selected chip) resets when switching sets.
      return <GoalPage key={route.goalId} goalId={route.goalId} />
    case 'legendary-trinkets':
      return <LegendaryTrinketsPage />
    case 'dragon-response-missions':
      return <DragonResponseMissionsPage />
    case 'wallet':
      return <WalletPage />
    case 'play-sessions':
      return <PlaySessionsPage />
    case 'minis':
      return <MinisPage />
    case 'materials':
      return <MaterialsPage />
    case 'crafting-calculator':
      return <CraftingCalculatorPage />
    case 'legendary-armory':
      return <LegendaryArmoryPage />
    case 'mastery-points':
      return <MasteryPointsPage />
    case 'killproof':
      return <KillproofPage />
    case 'useful-links':
      return <UsefulLinksPage />
    case 'combat-logs':
      return <CombatLogsPage key={route.uploadId ?? 'list'} uploadId={route.uploadId} />
    case 'bank':
      return <BankPage />
    case 'characters':
      // Keyed so per-character UI state (selected tabs) resets when switching characters.
      return route.characterName ? (
        <CharacterDetailPage
          key={route.characterName}
          characterName={route.characterName}
          section={route.section ?? 'equipment'}
        />
      ) : (
        <CharactersPage />
      )
    case 'achievements':
      return <AchievementsPage categoryId={route.categoryId} achievementId={route.achievementId} view={route.view} />
    case 'settings':
      return <SettingsPage tab={route.tab} />
  }
}

export function AppShell() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null

  return (
    // Navigation sits outside the account-keyed sync so switching accounts keeps the current page.
    <NavigationProvider accountId={activeAccount.id}>
      <EventReminderProvider>
        <SyncProvider key={activeAccount.id} accountId={activeAccount.id}>
          <AchievementsProvider accountId={activeAccount.id}>
            <NotesProvider accountId={activeAccount.id}>
              <WalletSessionProvider accountId={activeAccount.id}>
                <EventLootProvider accountId={activeAccount.id}>
                  {/* Keyed so a pending calculator edit is saved to the account it belongs to before switching. */}
                  <CraftingCalculatorProvider key={activeAccount.id} accountId={activeAccount.id}>
                    <WikiProvider>
                      <div className="app-shell">
                        <Sidebar />
                        <main className="app-main">
                          <TopBar />
                          <OfflineBanner />
                          <CurrentPage />
                        </main>
                        <WikiPanel />
                      </div>
                    </WikiProvider>
                  </CraftingCalculatorProvider>
                </EventLootProvider>
              </WalletSessionProvider>
            </NotesProvider>
          </AchievementsProvider>
        </SyncProvider>
      </EventReminderProvider>
    </NavigationProvider>
  )
}
