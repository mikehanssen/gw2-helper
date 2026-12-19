import { z } from 'zod'

export const DASHBOARD_WIDGET_IDS = [
  'wv-daily',
  'wv-weekly',
  'wv-special',
  'daily-fractals',
  'weekly-raids',
  'world-bosses-today',
  'pact-agents',
  'provisioner-tokens',
  'tracked-achievements'
] as const

export const dashboardWidgetIdSchema = z.enum(DASHBOARD_WIDGET_IDS)
export type DashboardWidgetId = z.infer<typeof dashboardWidgetIdSchema>

export const DASHBOARD_WIDGET_LABELS: Readonly<Record<DashboardWidgetId, string>> = {
  'wv-daily': "Wizard's Vault · Daily",
  'wv-weekly': "Wizard's Vault · Weekly",
  'wv-special': "Wizard's Vault · Special",
  'daily-fractals': 'Daily fractals',
  'weekly-raids': 'Weekly raids',
  'world-bosses-today': 'World bosses today',
  'pact-agents': 'Pact Supply Network Agents',
  'provisioner-tokens': 'Provisioner tokens',
  'tracked-achievements': 'Tracked achievements'
}

export const WIZARDS_VAULT_WIDGET_IDS: readonly DashboardWidgetId[] = ['wv-daily', 'wv-weekly', 'wv-special']

/** Stores what is hidden, so widgets added in later versions show up by default. */
export const dashboardPreferencesSchema = z.object({
  hiddenWidgets: z.array(dashboardWidgetIdSchema).default([])
})

export type DashboardPreferences = z.infer<typeof dashboardPreferencesSchema>

export const DEFAULT_DASHBOARD_PREFERENCES: DashboardPreferences = { hiddenWidgets: [] }

export function isWidgetVisible(preferences: Readonly<DashboardPreferences>, widgetId: DashboardWidgetId): boolean {
  return !preferences.hiddenWidgets.includes(widgetId)
}

export function withWidgetVisibility(
  preferences: Readonly<DashboardPreferences>,
  widgetId: DashboardWidgetId,
  isVisible: boolean
): DashboardPreferences {
  const others = preferences.hiddenWidgets.filter((id) => id !== widgetId)
  return { ...preferences, hiddenWidgets: isVisible ? others : [...others, widgetId] }
}
