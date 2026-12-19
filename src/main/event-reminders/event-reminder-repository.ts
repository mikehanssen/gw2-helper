import { z } from 'zod'
import { DEFAULT_EVENT_REMINDER_SETTINGS, eventReminderSettingsSchema } from '@shared/event-timers/event-reminders.ts'
import type { EventReminderSettings } from '@shared/event-timers/event-reminders.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  settings: eventReminderSettingsSchema
})

type StoreFile = z.infer<typeof storeFileSchema>

export type EventReminderSettingsUpdater = (current: EventReminderSettings) => EventReminderSettings

/** App-wide reminder choices (not per account): which events ring and how early. */
export interface EventReminderRepository {
  find: () => Promise<EventReminderSettings>
  update: (updater: EventReminderSettingsUpdater) => Promise<EventReminderSettings>
}

export function createFileEventReminderRepository(filePath: string): EventReminderRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, settings: DEFAULT_EVENT_REMINDER_SETTINGS },
    label: 'Event reminder store'
  })

  return {
    find: () => store.exclusive(async (file) => file.settings),

    update: (updater) =>
      store.exclusive(async (file, save) => {
        const next = eventReminderSettingsSchema.parse(updater(file.settings))
        await save({ ...file, settings: next })
        return next
      })
  }
}
