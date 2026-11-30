import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { registerMaterialsHandlers } from '@main/ipc/register-materials-handlers.ts'
import type { MaterialStorageService } from '@main/materials/material-storage-service.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const STORAGE = { fetchedAt: '2026-11-30T12:00:00.000Z', categories: [] }

describe('registerMaterialsHandlers', () => {
  let service: MaterialStorageService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    service = { getStorage: vi.fn(async () => STORAGE) }
    isTrusted = true
    registerMaterialsHandlers(service, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.materialStorage)
    if (!handler) throw new Error('No materials handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getStorage_validAccountId_returnsStorage', async () => {
    await expect(invoke('account-guid-1')).resolves.toEqual({ success: true, data: STORAGE, error: null })
    expect(service.getStorage).toHaveBeenCalledWith('account-guid-1')
  })

  it('test_getStorage_invalidInput_failsWithoutCallingService', async () => {
    await expect(invoke('')).resolves.toMatchObject({ success: false })
    expect(service.getStorage).not.toHaveBeenCalled()
  })

  it('test_getStorage_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke('account-guid-1')).resolves.toMatchObject({ success: false })
    expect(service.getStorage).not.toHaveBeenCalled()
  })
})
