import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { CharactersService } from '@main/characters/characters-service.ts'
import type { MapCompletionRepository } from '@main/characters/map-completion-repository.ts'
import { registerCharacterHandlers } from '@main/ipc/register-character-handlers.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id
const QUEENSDALE = 15

describe('registerCharacterHandlers', () => {
  let service: CharactersService
  let repository: MapCompletionRepository

  beforeEach(() => {
    handlers.clear()
    service = {
      getOverview: vi.fn(async () => ({ fetchedAt: '', characters: [] })),
      getDetail: vi.fn(),
      getStoryJournal: vi.fn(async () => ({ fetchedAt: '', seasons: [] })),
      clear: vi.fn()
    }
    repository = {
      findByAccountId: vi.fn(async () => ({})),
      setCompleted: vi.fn(async () => ({ 'Test One': [QUEENSDALE] })),
      delete: vi.fn(async () => undefined)
    }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerCharacterHandlers
    >[0]['accountService']
    registerCharacterHandlers(
      { accountService, charactersService: service, mapCompletionRepository: repository },
      () => true
    )
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_overview_validInput_passesForce', async () => {
    await expect(invoke(IPC_CHANNELS.charactersOverview, { accountId: ACCOUNT_ID, force: true })).resolves.toMatchObject({
      success: true
    })
    expect(service.getOverview).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
  })

  it('test_storyJournal_trimsCharacterName', async () => {
    await invoke(IPC_CHANNELS.charactersStoryJournal, { accountId: ACCOUNT_ID, characterName: ' Test One ', force: false })

    expect(service.getStoryJournal).toHaveBeenCalledWith(ACCOUNT_ID, 'Test One', { force: false })
  })

  it('test_detail_blankOrTooLongName_failsWithoutCallingService', async () => {
    await expect(
      invoke(IPC_CHANNELS.charactersDetail, { accountId: ACCOUNT_ID, characterName: '  ', force: false })
    ).resolves.toMatchObject({ success: false })
    await expect(
      invoke(IPC_CHANNELS.charactersDetail, { accountId: ACCOUNT_ID, characterName: 'x'.repeat(65), force: false })
    ).resolves.toMatchObject({ success: false })
    expect(service.getDetail).not.toHaveBeenCalled()
  })

  it('test_setMapCompleted_validInput_storesChange', async () => {
    const input = { accountId: ACCOUNT_ID, characterName: 'Test One', mapId: QUEENSDALE, isCompleted: true }

    await expect(invoke(IPC_CHANNELS.charactersSetMapCompleted, input)).resolves.toEqual({
      success: true,
      data: { 'Test One': [QUEENSDALE] },
      error: null
    })
    expect(repository.setCompleted).toHaveBeenCalledWith(ACCOUNT_ID, {
      characterName: 'Test One',
      mapId: QUEENSDALE,
      isCompleted: true
    })
  })

  it('test_setMapCompleted_unknownMapOrAccount_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.charactersSetMapCompleted, {
        accountId: ACCOUNT_ID,
        characterName: 'Test One',
        mapId: 999_999,
        isCompleted: true
      })
    ).resolves.toMatchObject({ success: false })
    await expect(
      invoke(IPC_CHANNELS.charactersSetMapCompleted, {
        accountId: 'removed-account',
        characterName: 'Test One',
        mapId: QUEENSDALE,
        isCompleted: true
      })
    ).resolves.toEqual({ success: false, data: null, error: 'Account not found.' })
    expect(repository.setCompleted).not.toHaveBeenCalled()
  })
})
