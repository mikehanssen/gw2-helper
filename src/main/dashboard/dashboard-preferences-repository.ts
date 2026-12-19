import { z } from 'zod'
import { DEFAULT_DASHBOARD_PREFERENCES, dashboardPreferencesSchema, dashboardWidgetIdSchema } from '@shared/dashboard.ts'
import type { DashboardPreferences } from '@shared/dashboard.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'

// Widgets removed in later versions are dropped on read instead of failing (and quarantining) the whole store.
const storedPreferencesSchema = z.object({
  hiddenWidgets: z
    .array(z.string())
    .default([])
    .transform((ids) => ids.flatMap((id) => dashboardWidgetIdSchema.safeParse(id).data ?? []))
})

export type DashboardPreferencesUpdater = (current: DashboardPreferences) => DashboardPreferences

export interface DashboardPreferencesRepository {
  /** Returns the defaults (everything visible) for accounts that have never been saved. */
  findByAccountId: (accountId: string) => Promise<DashboardPreferences>
  update: (accountId: string, updater: DashboardPreferencesUpdater) => Promise<DashboardPreferences>
  delete: (accountId: string) => Promise<void>
}

export function createFileDashboardPreferencesRepository(filePath: string): DashboardPreferencesRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: dashboardPreferencesSchema,
    storedSchema: storedPreferencesSchema,
    defaultValue: DEFAULT_DASHBOARD_PREFERENCES,
    label: 'Dashboard preferences store'
  })
}
