import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { ChecklistRepository } from '@main/dashboard/checklist-repository.ts'
import { registerChecklistHandlers } from '@main/ipc/register-checklist-handlers.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id
const PROGRESS = { periodStart: '2026-12-09T00:00:00.000Z', done: ['The Fox'] }

describe('registerChecklistHandlers', () => {
  let repository: ChecklistRepository

  beforeEach(() => {
    handlers.clear()
    repository = {
      findByAccountId: vi.fn(async () => PROGRESS),
      setDone: vi.fn(async () => PROGRESS),
      delete: vi.fn(async () => undefined)
    }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerChecklistHandlers
    >[0]['accountService']
    registerChecklistHandlers({ accountService, checklistRepository: repository }, () => true)
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getChecklist_readsThatChecklist', async () => {
    await invoke(IPC_CHANNELS.dashboardChecklist, { accountId: ACCOUNT_ID, checklistId: 'pact-agents' })

    expect(repository.findByAccountId).toHaveBeenCalledWith(ACCOUNT_ID, 'pact-agents')
  })

  it('test_setDone_knownItem_saves', async () => {
    const input = { accountId: ACCOUNT_ID, checklistId: 'pact-agents', item: 'The Fox', isDone: true }

    const result = await invoke(IPC_CHANNELS.dashboardSetChecklistItemDone, input)

    expect(result).toEqual({ success: true, data: PROGRESS, error: null })
    expect(repository.setDone).toHaveBeenCalledWith(ACCOUNT_ID, { checklistId: 'pact-agents', item: 'The Fox', isDone: true })
  })

  it('test_setDone_itemFromOtherChecklist_rejectsWithoutSaving', async () => {
    const input = { accountId: ACCOUNT_ID, checklistId: 'pact-agents', item: 'Pact', isDone: true }

    const result = await invoke(IPC_CHANNELS.dashboardSetChecklistItemDone, input)

    expect(result.success).toBe(false)
    expect(repository.setDone).not.toHaveBeenCalled()
  })

  it('test_setDone_unknownChecklist_rejectsWithoutSaving', async () => {
    const input = { accountId: ACCOUNT_ID, checklistId: 'nope', item: 'The Fox', isDone: true }

    const result = await invoke(IPC_CHANNELS.dashboardSetChecklistItemDone, input)

    expect(result.success).toBe(false)
    expect(repository.setDone).not.toHaveBeenCalled()
  })

  it('test_setDone_unknownAccount_rejectsWithoutSaving', async () => {
    const input = { accountId: 'missing', checklistId: 'pact-agents', item: 'The Fox', isDone: true }

    const result = await invoke(IPC_CHANNELS.dashboardSetChecklistItemDone, input)

    expect(result.success).toBe(false)
    expect(repository.setDone).not.toHaveBeenCalled()
  })
})
