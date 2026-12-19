import { Notification } from 'electron'
import { z } from 'zod'
import { reminderLeadMinutesSchema } from '@shared/event-timers/event-reminders.ts'
import type { EventReminderSettings, EventReminderState } from '@shared/event-timers/event-reminders.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { EventReminderService } from '@main/event-reminders/event-reminder-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const setRemindedInputSchema = z.object({ key: z.string().min(1), isReminded: z.boolean() })

function withSupport(settings: EventReminderSettings): EventReminderState {
  return { settings, isSupported: Notification.isSupported() }
}

export function registerEventReminderHandlers(service: EventReminderService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.eventRemindersState, 'event reminders state', async () => withSupport(await service.getSettings()))
  handle(IPC_CHANNELS.eventRemindersSetEnabled, 'event reminders set enabled', async (input) =>
    withSupport(await service.setEnabled(z.boolean().parse(input)))
  )
  handle(IPC_CHANNELS.eventRemindersSetLeadMinutes, 'event reminders set lead time', async (input) =>
    withSupport(await service.setLeadMinutes(reminderLeadMinutesSchema.parse(input)))
  )
  handle(IPC_CHANNELS.eventRemindersSetReminded, 'event reminders set reminded', async (input) => {
    const { key, isReminded } = setRemindedInputSchema.parse(input)
    return withSupport(await service.setReminded(key, isReminded))
  })
}
