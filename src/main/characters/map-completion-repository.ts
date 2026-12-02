import { z } from 'zod'
import { withMapCompleted } from '@shared/map-completion-maps.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

/** Completed map IDs per character name, per account. */
const accountCompletionSchema = z.record(z.string(), z.array(z.number().int()))

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), accountCompletionSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type MapCompletion = z.infer<typeof accountCompletionSchema>

export interface MapCompletionRepository {
  /** Every character's hand-ticked maps; empty for accounts that never ticked one. */
  findByAccountId: (accountId: string) => Promise<MapCompletion>
  setCompleted: (
    accountId: string,
    input: Readonly<{ characterName: string; mapId: number; isCompleted: boolean }>
  ) => Promise<MapCompletion>
  delete: (accountId: string) => Promise<void>
}

export function createFileMapCompletionRepository(filePath: string): MapCompletionRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Map completion store'
  })

  return {
    findByAccountId: (accountId) => store.exclusive(async (file) => file.accounts[accountId] ?? {}),

    setCompleted: (accountId, { characterName, mapId, isCompleted }) =>
      store.exclusive(async (file, save) => {
        const account = file.accounts[accountId] ?? {}
        const next = { ...account, [characterName]: withMapCompleted(account[characterName] ?? [], mapId, isCompleted) }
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
