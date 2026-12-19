import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { registerMasteryPointsHandlers } from '@main/ipc/register-mastery-points-handlers.ts'
import type { MasteryPointsService } from '@main/mastery-points/mastery-points-service.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const OVERVIEW = { fetchedAt: '2026-12-01T12:00:00.000Z', isCatalogStale: false, regions: [] }

describe('registerMasteryPointsHandlers', () => {
  let service: MasteryPointsService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    service = { getOverview: vi.fn(async () => OVERVIEW), clear: vi.fn() }
    isTrusted = true
    registerMasteryPointsHandlers(service, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.masteryPoints)
    if (!handler) throw new Error('No mastery points handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getOverview_validInput_passesForceToService', async () => {
    await expect(invoke({ accountId: 'account-guid-1', force: true })).resolves.toEqual({
      success: true,
      data: OVERVIEW,
      error: null
    })
    expect(service.getOverview).toHaveBeenCalledWith('account-guid-1', { force: true })
  })

  it('test_getOverview_invalidInput_failsWithoutCallingService', async () => {
    await expect(invoke({ accountId: '', force: false })).resolves.toMatchObject({ success: false })
    expect(service.getOverview).not.toHaveBeenCalled()
  })

  it('test_getOverview_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke({ accountId: 'account-guid-1', force: false })).resolves.toMatchObject({ success: false })
    expect(service.getOverview).not.toHaveBeenCalled()
  })
})
