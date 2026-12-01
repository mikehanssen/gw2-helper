import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { registerLegendaryArmoryHandlers } from '@main/ipc/register-legendary-armory-handlers.ts'
import type { LegendaryArmoryService } from '@main/legendary-armory/legendary-armory-service.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ARMORY = { fetchedAt: '2026-12-01T12:00:00.000Z', categories: [] }

describe('registerLegendaryArmoryHandlers', () => {
  let service: LegendaryArmoryService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    service = { getArmory: vi.fn(async () => ARMORY) }
    isTrusted = true
    registerLegendaryArmoryHandlers(service, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.legendaryArmory)
    if (!handler) throw new Error('No legendary armory handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getArmory_validAccountId_returnsArmory', async () => {
    await expect(invoke('account-guid-1')).resolves.toEqual({ success: true, data: ARMORY, error: null })
    expect(service.getArmory).toHaveBeenCalledWith('account-guid-1')
  })

  it('test_getArmory_invalidInput_failsWithoutCallingService', async () => {
    await expect(invoke('')).resolves.toMatchObject({ success: false })
    expect(service.getArmory).not.toHaveBeenCalled()
  })

  it('test_getArmory_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke('account-guid-1')).resolves.toMatchObject({ success: false })
    expect(service.getArmory).not.toHaveBeenCalled()
  })
})
