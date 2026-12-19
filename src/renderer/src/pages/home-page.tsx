import { CustomizeDashboard } from '@renderer/components/dashboard/customize-dashboard.tsx'
import { PactAgentsSection } from '@renderer/components/dashboard/pact-agents-section.tsx'
import { ProvisionerTokensSection } from '@renderer/components/dashboard/provisioner-tokens-section.tsx'
import { DailyFractalsSection } from '@renderer/components/dashboard/daily-fractals-section.tsx'
import { useDailyFractals } from '@renderer/components/dashboard/use-daily-fractals.ts'
import { useChecklist } from '@renderer/components/dashboard/use-checklist.ts'
import { useDashboardPreferences } from '@renderer/components/dashboard/use-dashboard-preferences.ts'
import { TrackedAchievementsSection } from '@renderer/components/dashboard/tracked-achievements-section.tsx'
import { useProvisionerTokens } from '@renderer/components/dashboard/use-provisioner-tokens.ts'
import { useWeeklyRaids } from '@renderer/components/dashboard/use-weekly-raids.ts'
import { useWizardsVault } from '@renderer/components/dashboard/use-wizards-vault.ts'
import { WeeklyRaidsSection } from '@renderer/components/dashboard/weekly-raids-section.tsx'
import { WizardsVaultSection } from '@renderer/components/dashboard/wizards-vault-section.tsx'
import { WorldBossesTodaySection } from '@renderer/components/dashboard/world-bosses-today-section.tsx'
import { expansionName, expansions, firstName } from '@renderer/lib/account-format.ts'
import { useGoalVisibility } from '@renderer/navigation/goal-visibility-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { DASHBOARD_WIDGET_IDS, WIZARDS_VAULT_WIDGET_IDS } from '@shared/dashboard.ts'
import type { DashboardWidgetId } from '@shared/dashboard.ts'
import { isOpen } from '@shared/legendary/derived/goal-progress.ts'
import { LEGENDARY_GOALS } from '@shared/legendary/goals.ts'
import type { WizardsVaultPeriodId } from '@shared/wizards-vault.ts'

const ALL_EXPANSIONS_COUNT = 5

const WIZARDS_VAULT_PERIOD_BY_WIDGET: Readonly<Partial<Record<DashboardWidgetId, WizardsVaultPeriodId>>> = {
  'wv-daily': 'daily',
  'wv-weekly': 'weekly',
  'wv-special': 'special'
}

export function HomePage() {
  const { activeAccount } = useSession()
  const { goals } = useSync()
  const { visibility } = useGoalVisibility()
  const accountId = activeAccount?.id ?? ''
  const dashboard = useDashboardPreferences(accountId)
  const vaultPeriods = WIZARDS_VAULT_WIDGET_IDS.filter(dashboard.isVisible).flatMap(
    (widgetId) => WIZARDS_VAULT_PERIOD_BY_WIDGET[widgetId] ?? []
  )
  const vault = useWizardsVault(accountId, dashboard.isLoaded && vaultPeriods.length > 0)
  const fractals = useDailyFractals(accountId, dashboard.isLoaded && dashboard.isVisible('daily-fractals'))
  const raids = useWeeklyRaids(accountId, dashboard.isLoaded && dashboard.isVisible('weekly-raids'))
  const isProvisionerShown = dashboard.isLoaded && dashboard.isVisible('provisioner-tokens')
  const provisioner = useProvisionerTokens(accountId, isProvisionerShown)
  const provisionerChecklist = useChecklist(accountId, 'provisioner-tokens', isProvisionerShown)
  const pactAgentsChecklist = useChecklist(accountId, 'pact-agents', dashboard.isLoaded && dashboard.isVisible('pact-agents'))
  if (!activeAccount) return null

  // Armor sets always count; trinkets only once started and until finished, so nine untouched goals don't inflate it.
  const goalList = LEGENDARY_GOALS.filter((goal) => visibility[goal.kind])
    .map((goal) => ({ goal, progress: goals[goal.id].progress }))
    .filter(({ goal, progress }) => goal.kind === 'armor' || (progress.done > 0 && progress.percentage < 100))
  // Steps in each goal's current phase that are still open: the ones that can be worked on now.
  const doableNow = goalList.reduce((total, { progress }) => {
    const phase = progress.phases[progress.currentPhaseIndex]
    return total + (phase?.results.filter(isOpen).length ?? 0)
  }, 0)
  const owned = expansions(activeAccount.access)
  const show = (widgetId: DashboardWidgetId) => dashboard.isLoaded && dashboard.isVisible(widgetId)
  const isEmpty = dashboard.isLoaded && !DASHBOARD_WIDGET_IDS.some(dashboard.isVisible)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Welcome back, {firstName(activeAccount.name)}</h1>
          <p className="muted">
            {goalList.length} active goals · {doableNow} steps you can do today
          </p>
        </div>
        <div className="header-chips">
          <CustomizeDashboard isVisible={dashboard.isVisible} onChange={dashboard.setVisible} />
          <span className="chip chip--muted">Since {new Date(activeAccount.created).getFullYear()}</span>
          {owned.length === ALL_EXPANSIONS_COUNT ? (
            <span className="chip chip--muted">All {ALL_EXPANSIONS_COUNT} expansions</span>
          ) : (
            owned.map((key) => (
              <span key={key} className="chip chip--muted">
                {expansionName(key)}
              </span>
            ))
          )}
        </div>
      </header>

      {dashboard.error && (
        <p className="error-text" role="alert">
          Dashboard layout could not be loaded or saved: {dashboard.error}
        </p>
      )}

      {isEmpty && (
        <p className="card card--padded muted">All dashboard widgets are hidden. Use Customize to bring them back.</p>
      )}

      {vaultPeriods.length > 0 && dashboard.isLoaded && <WizardsVaultSection periods={vaultPeriods} state={vault} />}

      {show('daily-fractals') && <DailyFractalsSection state={fractals} />}

      {show('weekly-raids') && <WeeklyRaidsSection state={raids} />}

      {show('world-bosses-today') && <WorldBossesTodaySection />}

      {show('pact-agents') && <PactAgentsSection checklist={pactAgentsChecklist} />}

      {show('provisioner-tokens') && <ProvisionerTokensSection state={provisioner} progress={provisionerChecklist} />}

      {show('tracked-achievements') && <TrackedAchievementsSection />}
    </div>
  )
}
