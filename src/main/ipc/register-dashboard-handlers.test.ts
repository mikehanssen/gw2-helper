import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { DashboardPreferencesRepository } from '@main/dashboard/dashboard-preferences-repository.ts'
import { registerDashboardHandlers } from '@main/ipc/register-dashboard-handlers.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id

describe('registerDashboardHandlers', () => {
  let repository: DashboardPreferencesRepository
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    repository = {
      findByAccountId: vi.fn(async () => ({ hiddenWidgets: [] })),
      update: vi.fn(async (_accountId, updater) => updater({ hiddenWidgets: [] })),
      delete: vi.fn(async () => undefined)
    }
    isTrusted = true
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerDashboardHandlers
    >[0]['accountService']
    registerDashboardHandlers({ accountService, preferencesRepository: repository }, () => isTrusted)
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getPreferences_validAccountId_returnsPreferences', async () => {
    await expect(invoke(IPC_CHANNELS.dashboardPreferences, ACCOUNT_ID)).resolves.toEqual({
      success: true,
      data: { hiddenWidgets: [] },
      error: null
    })
  })

  it('test_setWidgetVisible_hide_storesHiddenWidget', async () => {
    const result = await invoke(IPC_CHANNELS.dashboardSetWidgetVisible, {
      accountId: ACCOUNT_ID,
      widgetId: 'wv-daily',
      isVisible: false
    })

    expect(result).toEqual({ success: true, data: { hiddenWidgets: ['wv-daily'] }, error: null })
  })

  it('test_setWidgetVisible_unknownWidget_failsWithoutSaving', async () => {
    const input = { accountId: ACCOUNT_ID, widgetId: 'not-a-widget', isVisible: false }

    await expect(invoke(IPC_CHANNELS.dashboardSetWidgetVisible, input)).resolves.toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_setWidgetVisible_unknownAccount_failsWithoutSaving', async () => {
    const input = { accountId: 'removed-account', widgetId: 'wv-daily', isVisible: false }

    await expect(invoke(IPC_CHANNELS.dashboardSetWidgetVisible, input)).resolves.toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_setWidgetVisible_untrustedSender_isRejected', async () => {
    isTrusted = false
    const input = { accountId: ACCOUNT_ID, widgetId: 'wv-daily', isVisible: false }

    await expect(invoke(IPC_CHANNELS.dashboardSetWidgetVisible, input)).resolves.toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })
})
