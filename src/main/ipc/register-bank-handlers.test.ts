import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { BankService } from '@main/bank/bank-service.ts'
import { registerBankHandlers } from '@main/ipc/register-bank-handlers.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const CONTENTS = { fetchedAt: '2026-12-01T12:00:00.000Z', tabs: [] }

describe('registerBankHandlers', () => {
  let service: BankService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    service = { getContents: vi.fn(async () => CONTENTS) }
    isTrusted = true
    registerBankHandlers(service, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.bankContents)
    if (!handler) throw new Error('No bank handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getContents_validAccountId_returnsContents', async () => {
    await expect(invoke('account-guid-1')).resolves.toEqual({ success: true, data: CONTENTS, error: null })
    expect(service.getContents).toHaveBeenCalledWith('account-guid-1')
  })

  it('test_getContents_invalidInput_failsWithoutCallingService', async () => {
    await expect(invoke('')).resolves.toMatchObject({ success: false })
    expect(service.getContents).not.toHaveBeenCalled()
  })

  it('test_getContents_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke('account-guid-1')).resolves.toMatchObject({ success: false })
    expect(service.getContents).not.toHaveBeenCalled()
  })
})
