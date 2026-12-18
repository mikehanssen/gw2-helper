import { z } from 'zod'
import { DEFAULT_COMBAT_LOG_SETTINGS } from '@shared/combat-logs.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

// Every field has a default, so settings added later never quarantine an older file.
const arcdpsSettingsSchema = z.object({
  /** Picked by the user; null means auto-detect. */
  gw2Dir: z.string().nullable().default(null),
  /** Picked by the user; null means read it from arcdps.ini or use the default. */
  logDirOverride: z.string().nullable().default(null),
  autoUpload: z.boolean().default(DEFAULT_COMBAT_LOG_SETTINGS.autoUpload),
  anonymous: z.boolean().default(DEFAULT_COMBAT_LOG_SETTINGS.anonymous),
  /** User labels for species IDs the boss catalog does not know, keyed by decimal ID. */
  customBossNames: z.record(z.string(), z.string().max(80)).default({}),
  /** dps.report userToken, encrypted with the OS credential store. */
  encryptedUserToken: z.string().nullable().default(null)
})

export type ArcdpsSettings = z.infer<typeof arcdpsSettingsSchema>

const DEFAULT_SETTINGS: ArcdpsSettings = arcdpsSettingsSchema.parse({})

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  settings: arcdpsSettingsSchema
})

type StoreFile = z.infer<typeof storeFileSchema>

/** App-wide arcdps and dps.report settings (not per account). */
export interface ArcdpsSettingsRepository {
  find: () => Promise<ArcdpsSettings>
  update: (updater: (current: ArcdpsSettings) => ArcdpsSettings) => Promise<ArcdpsSettings>
}

export function createFileArcdpsSettingsRepository(filePath: string): ArcdpsSettingsRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, settings: DEFAULT_SETTINGS },
    label: 'arcdps settings store'
  })

  return {
    find: () => store.exclusive(async (file) => file.settings),

    update: (updater) =>
      store.exclusive(async (file, save) => {
        const next = arcdpsSettingsSchema.parse(updater(file.settings))
        await save({ ...file, settings: next })
        return next
      })
  }
}
