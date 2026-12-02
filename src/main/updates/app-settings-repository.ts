import { z } from 'zod'
import { DEFAULT_APP_SETTINGS, appSettingsSchema } from '@shared/updates.ts'
import type { AppSettings } from '@shared/updates.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

// Every field has a default, so settings added later never quarantine an older file.
const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  settings: z.object({ includePrereleases: z.boolean().default(DEFAULT_APP_SETTINGS.includePrereleases) })
})

type StoreFile = z.infer<typeof storeFileSchema>

export type AppSettingsUpdater = (current: AppSettings) => AppSettings

/** App-wide settings (not per account). */
export interface AppSettingsRepository {
  find: () => Promise<AppSettings>
  update: (updater: AppSettingsUpdater) => Promise<AppSettings>
}

export function createFileAppSettingsRepository(filePath: string): AppSettingsRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, settings: DEFAULT_APP_SETTINGS },
    label: 'App settings store'
  })

  return {
    find: () => store.exclusive(async (file) => file.settings),

    update: (updater) =>
      store.exclusive(async (file, save) => {
        const next = appSettingsSchema.parse(updater(file.settings))
        await save({ ...file, settings: next })
        return next
      })
  }
}
