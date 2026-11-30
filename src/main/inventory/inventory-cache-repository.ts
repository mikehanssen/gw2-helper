import { z } from 'zod'
import { inventoryIndexSchema } from '@shared/inventory.ts'
import type { InventoryIndex } from '@shared/inventory.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), inventoryIndexSchema)
})

export interface InventoryCacheRepository {
  findByAccountId: (accountId: string) => Promise<InventoryIndex | null>
  save: (accountId: string, index: InventoryIndex) => Promise<void>
  delete: (accountId: string) => Promise<void>
}

/** Last built inventory index per account, so searching works instantly after a restart. */
export function createFileInventoryCacheRepository(filePath: string): InventoryCacheRepository {
  const store = createJsonFileStore({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Inventory cache'
  })

  return {
    findByAccountId: (accountId) => store.exclusive(async (file) => file.accounts[accountId] ?? null),

    save: (accountId, index) =>
      store.exclusive(async (file, save) => {
        await save({ ...file, accounts: { ...file.accounts, [accountId]: index } })
      }),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
