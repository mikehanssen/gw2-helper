import { DEFAULT_NOTES, notesSchema } from '@shared/notes.ts'
import type { Notes } from '@shared/notes.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'

export type NotesUpdater = (current: Notes) => Notes

export interface NotesRepository {
  /** Returns no notes for accounts that have never saved one. */
  findByAccountId: (accountId: string) => Promise<Notes>
  update: (accountId: string, updater: NotesUpdater) => Promise<Notes>
  delete: (accountId: string) => Promise<void>
}

export function createFileNotesRepository(filePath: string): NotesRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: notesSchema,
    defaultValue: DEFAULT_NOTES,
    label: 'Notes store'
  })
}
