import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { noteKeySchema, noteTextSchema, withNote } from '@shared/notes.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { handleAccountId, handleAccountWrite } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { NotesRepository } from '@main/notes/notes-repository.ts'

const setNoteInputSchema = z.object({ accountId: accountIdInputSchema, key: noteKeySchema, text: noteTextSchema })

interface NotesHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  notesRepository: NotesRepository
}

export function registerNotesHandlers(
  { accountService, notesRepository }: Readonly<NotesHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountId(handle, IPC_CHANNELS.notesGet, 'notes', (accountId) => notesRepository.findByAccountId(accountId))

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.notesSet,
    'set note',
    setNoteInputSchema,
    async ({ accountId, key, text }) =>
      notesRepository.update(accountId, (notes) => withNote(notes, key, text))
  )
}
