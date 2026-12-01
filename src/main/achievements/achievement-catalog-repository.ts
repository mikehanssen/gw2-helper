import { z } from 'zod'
import { achievementCatalogSchema } from '@shared/achievements.ts'
import type { AchievementCatalog } from '@shared/achievements.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  catalog: achievementCatalogSchema.nullable()
})

export interface AchievementCatalogRepository {
  /** Null until the first successful download. */
  find: () => Promise<AchievementCatalog | null>
  save: (catalog: Readonly<AchievementCatalog>) => Promise<void>
}

/** Public achievement definitions are large (~8k entries), so they survive restarts on disk. */
export function createFileAchievementCatalogRepository(filePath: string): AchievementCatalogRepository {
  const store = createJsonFileStore({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, catalog: null },
    label: 'Achievement catalog cache'
  })

  return {
    find: () => store.exclusive(async (file) => file.catalog),
    save: (catalog) => store.exclusive(async (file, save) => save({ ...file, catalog: { ...catalog } }))
  }
}
