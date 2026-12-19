import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { InventoryCleanupService } from '@main/inventory/inventory-cleanup-service.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'
import { registerInventoryHandlers } from '@main/ipc/register-inventory-handlers.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const PLAN = { fetchedAt: '2026-12-19T10:00:00.000Z', groups: [] }

describe('registerInventoryHandlers', () => {
  let inventoryCleanupService: InventoryCleanupService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    const inventoryService: InventoryService = { getIndex: vi.fn() }
    inventoryCleanupService = { getPlan: vi.fn(async () => PLAN) }
    isTrusted = true
    registerInventoryHandlers({ inventoryService, inventoryCleanupService }, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.inventoryCleanup)
    if (!handler) throw new Error('No inventory cleanup handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getCleanupPlan_validInput_returnsPlan', async () => {
    await expect(invoke({ accountId: 'account-guid-1', force: true })).resolves.toEqual({ success: true, data: PLAN, error: null })
    expect(inventoryCleanupService.getPlan).toHaveBeenCalledWith('account-guid-1', { force: true })
  })

  it('test_getCleanupPlan_invalidInput_failsWithoutCallingService', async () => {
    await expect(invoke({ accountId: '' })).resolves.toMatchObject({ success: false })
    expect(inventoryCleanupService.getPlan).not.toHaveBeenCalled()
  })

  it('test_getCleanupPlan_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke({ accountId: 'account-guid-1', force: false })).resolves.toMatchObject({ success: false })
    expect(inventoryCleanupService.getPlan).not.toHaveBeenCalled()
  })
})
