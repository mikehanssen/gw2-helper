import { z } from 'zod'
import { DEFAULT_DASHBOARD_PREFERENCES, dashboardPreferencesSchema, dashboardWidgetIdSchema } from '@shared/dashboard.ts'
import type { DashboardPreferences } from '@shared/dashboard.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

// Widgets removed in later versions are dropped on read instead of failing (and quarantining) the whole store.
const storedPreferencesSchema = z.object({
  hiddenWidgets: z
    .array(z.string())
    .default([])
    .transform((ids) => ids.flatMap((id) => dashboardWidgetIdSchema.safeParse(id).data ?? []))
})

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), storedPreferencesSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type DashboardPreferencesUpdater = (current: DashboardPreferences) => DashboardPreferences

export interface DashboardPreferencesRepository {
  /** Returns the defaults (everything visible) for accounts that have never been saved. */
  findByAccountId: (accountId: string) => Promise<DashboardPreferences>
  update: (accountId: string, updater: DashboardPreferencesUpdater) => Promise<DashboardPreferences>
  delete: (accountId: string) => Promise<void>
}

export function createFileDashboardPreferencesRepository(filePath: string): DashboardPreferencesRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Dashboard preferences store'
  })

  return {
    findByAccountId: (accountId) =>
      store.exclusive(async (file) => file.accounts[accountId] ?? DEFAULT_DASHBOARD_PREFERENCES),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = dashboardPreferencesSchema.parse(
          updater(file.accounts[accountId] ?? DEFAULT_DASHBOARD_PREFERENCES)
        )
        await save({ ...file, accounts: { ...file.accounts, [accountId]: next } })
        return next
      }),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
