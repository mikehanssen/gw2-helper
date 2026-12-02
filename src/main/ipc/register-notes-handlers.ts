import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { noteKeySchema, noteTextSchema, withNote } from '@shared/notes.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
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

  handle(IPC_CHANNELS.notesGet, 'notes', (input) => notesRepository.findByAccountId(accountIdInputSchema.parse(input)))

  handle(IPC_CHANNELS.notesSet, 'set note', async (input) => {
    const { accountId, key, text } = setNoteInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return notesRepository.update(accountId, (notes) => withNote(notes, key, text))
  })
}
