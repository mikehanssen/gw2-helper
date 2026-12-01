import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { MAX_NOTE_LENGTH } from '@shared/notes.ts'
import type { Notes } from '@shared/notes.ts'
import { registerNotesHandlers } from '@main/ipc/register-notes-handlers.ts'
import type { NotesRepository } from '@main/notes/notes-repository.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id

describe('registerNotesHandlers', () => {
  let stored: Notes
  let repository: NotesRepository

  beforeEach(() => {
    handlers.clear()
    stored = { notes: {} }
    repository = {
      findByAccountId: vi.fn(async () => stored),
      update: vi.fn(async (_accountId, updater) => {
        stored = updater(stored)
        return stored
      }),
      delete: vi.fn(async () => undefined)
    }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerNotesHandlers
    >[0]['accountService']
    registerNotesHandlers({ accountService, notesRepository: repository }, () => true)
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_setNote_validInput_storesTrimmedText', async () => {
    const result = await invoke(IPC_CHANNELS.notesSet, { accountId: ACCOUNT_ID, key: 'achievement:7', text: ' Needs a group ' })

    expect(result).toEqual({ success: true, data: { notes: { 'achievement:7': 'Needs a group' } }, error: null })
  })

  it('test_setNote_tooLong_failsWithoutSaving', async () => {
    const input = { accountId: ACCOUNT_ID, key: 'step:a', text: 'x'.repeat(MAX_NOTE_LENGTH + 1) }

    await expect(invoke(IPC_CHANNELS.notesSet, input)).resolves.toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_setNote_invalidKey_failsWithoutSaving', async () => {
    await expect(invoke(IPC_CHANNELS.notesSet, { accountId: ACCOUNT_ID, key: 'x', text: 'a' })).resolves.toMatchObject({
      success: false
    })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_setNote_unknownAccount_failsWithoutSaving', async () => {
    await expect(invoke(IPC_CHANNELS.notesSet, { accountId: 'removed', key: 'step:a', text: 'a' })).resolves.toMatchObject({
      success: false
    })
    expect(repository.update).not.toHaveBeenCalled()
  })
})
