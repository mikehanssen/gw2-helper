import { z } from 'zod'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

/** Classification fields are absent on entries cached before the inventory cleanup existed. */
const detailsSchema = z.object({
  name: z.string(),
  icon: z.string().nullable(),
  rarity: z.string().nullable(),
  type: z.string().nullable().optional(),
  flags: z.array(z.string()).optional(),
  vendorValue: z.number().int().nullable().optional(),
  detailsType: z.string().nullable().optional()
})

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  items: z.record(z.string(), detailsSchema)
})

export type CachedItemDetails = z.infer<typeof detailsSchema>

export interface ItemDetailsRepository {
  findMany: (itemIds: readonly number[]) => Promise<Map<number, CachedItemDetails>>
  saveMany: (details: ReadonlyMap<number, CachedItemDetails>) => Promise<void>
}

/** Item names and icons are public and effectively immutable, so they are cached for good. */
export function createFileItemDetailsRepository(filePath: string): ItemDetailsRepository {
  const store = createJsonFileStore({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, items: {} },
    label: 'Item details cache'
  })

  return {
    findMany: (itemIds) =>
      store.exclusive(async (file) => {
        const found = new Map<number, CachedItemDetails>()
        for (const id of itemIds) {
          const details = file.items[String(id)]
          if (details) found.set(id, details)
        }
        return found
      }),

    saveMany: (details) =>
      store.exclusive(async (file, save) => {
        if (details.size === 0) return
        const added = Object.fromEntries([...details].map(([id, value]) => [String(id), value]))
        await save({ ...file, items: { ...file.items, ...added } })
      })
  }
}
