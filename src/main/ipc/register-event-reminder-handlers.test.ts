import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_EVENT_REMINDER_SETTINGS } from '@shared/event-timers/event-reminders.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { EventReminderService } from '@main/event-reminders/event-reminder-service.ts'
import { registerEventReminderHandlers } from '@main/ipc/register-event-reminder-handlers.ts'
import { ipcHandlers as handlers } from '@main/test-ipc.ts'

vi.mock('electron', async () => ({
  ...(await import('@main/test-ipc.ts')).electronMock,
  Notification: { isSupported: () => true }
}))

const EVENT = {} as IpcMainInvokeEvent

async function invoke(channel: string, input?: unknown): Promise<IpcResult<unknown>> {
  const handler = handlers.get(channel)
  if (!handler) throw new Error(`No handler for ${channel}`)
  return handler(EVENT, input)
}

describe('registerEventReminderHandlers', () => {
  let service: EventReminderService

  beforeEach(() => {
    handlers.clear()
    service = {
      start: vi.fn(),
      stop: vi.fn(),
      getSettings: vi.fn(async () => DEFAULT_EVENT_REMINDER_SETTINGS),
      setEnabled: vi.fn(async (isEnabled: boolean) => ({ ...DEFAULT_EVENT_REMINDER_SETTINGS, isEnabled })),
      setLeadMinutes: vi.fn(async (leadMinutes: number) => ({ ...DEFAULT_EVENT_REMINDER_SETTINGS, leadMinutes })),
      setReminded: vi.fn(async () => DEFAULT_EVENT_REMINDER_SETTINGS)
    }
    registerEventReminderHandlers(service, () => true)
  })

  it('test_state_returnsSettingsWithSupport', async () => {
    await expect(invoke(IPC_CHANNELS.eventRemindersState)).resolves.toEqual({
      success: true,
      data: { settings: DEFAULT_EVENT_REMINDER_SETTINGS, isSupported: true },
      error: null
    })
  })

  it('test_setLeadMinutes_outOfRange_failsWithoutSaving', async () => {
    const result = await invoke(IPC_CHANNELS.eventRemindersSetLeadMinutes, 90)

    expect(result.success).toBe(false)
    expect(service.setLeadMinutes).not.toHaveBeenCalled()
  })

  it('test_setReminded_validInput_passesKeyAndFlag', async () => {
    await invoke(IPC_CHANNELS.eventRemindersSetReminded, { key: 'core-wb:2', isReminded: true })

    expect(service.setReminded).toHaveBeenCalledWith('core-wb:2', true)
  })
})
