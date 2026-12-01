import { z } from 'zod'
import { DEFAULT_NOTES, notesSchema } from '@shared/notes.ts'
import type { Notes } from '@shared/notes.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), notesSchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

export type NotesUpdater = (current: Notes) => Notes

export interface NotesRepository {
  /** Returns no notes for accounts that have never saved one. */
  findByAccountId: (accountId: string) => Promise<Notes>
  update: (accountId: string, updater: NotesUpdater) => Promise<Notes>
  delete: (accountId: string) => Promise<void>
}

export function createFileNotesRepository(filePath: string): NotesRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Notes store'
  })

  return {
    findByAccountId: (accountId) => store.exclusive(async (file) => file.accounts[accountId] ?? DEFAULT_NOTES),

    update: (accountId, updater) =>
      store.exclusive(async (file, save) => {
        const next = notesSchema.parse(updater(file.accounts[accountId] ?? DEFAULT_NOTES))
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
