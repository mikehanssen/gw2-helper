import { z } from 'zod'
import { occurrencesBetween } from '@shared/event-timers/event-schedule.ts'
import type { EventMeta, EventOccurrence } from '@shared/event-timers/event-schedule.ts'
import { MS_PER_MINUTE } from '@shared/time.ts'

export const MIN_REMINDER_LEAD_MINUTES = 1
export const MAX_REMINDER_LEAD_MINUTES = 30

export const reminderLeadMinutesSchema = z
  .number()
  .int()
  .min(MIN_REMINDER_LEAD_MINUTES)
  .max(MAX_REMINDER_LEAD_MINUTES)

// Every field has a default, so settings added later never quarantine an older file.
export const eventReminderSettingsSchema = z.object({
  isEnabled: z.boolean().default(true),
  leadMinutes: reminderLeadMinutesSchema.default(5),
  /** `reminderKey(metaId, segmentId)` of every event with its bell on. */
  remindedKeys: z.array(z.string()).default([])
})

export type EventReminderSettings = z.infer<typeof eventReminderSettingsSchema>

export const DEFAULT_EVENT_REMINDER_SETTINGS: EventReminderSettings = eventReminderSettingsSchema.parse({})

export interface EventReminderState {
  settings: EventReminderSettings
  /** False where the OS offers no notifications at all; bells are then kept but never fire. */
  isSupported: boolean
}

/** Main → renderer push after a reminder notification was clicked. */
export interface EventReminderOpened {
  eventName: string
  isWaypointCopied: boolean
}

export function reminderKey(metaId: string, segmentId: number): string {
  return `${metaId}:${segmentId}`
}

export function isKnownReminderKey(metas: readonly EventMeta[], key: string): boolean {
  return metas.some((meta) => Object.keys(meta.segments).some((id) => reminderKey(meta.id, Number(id)) === key))
}

export function withReminded(
  settings: Readonly<EventReminderSettings>,
  key: string,
  isReminded: boolean
): EventReminderSettings {
  const others = settings.remindedKeys.filter((existing) => existing !== key)
  return { ...settings, remindedKeys: isReminded ? [...others, key] : others }
}

/**
 * Reminded occurrences whose reminder moment (`leadMinutes` before the start) falls in (from, to]. Consecutive
 * windows never overlap, so a scheduler that passes its previous tick as `from` notifies each start once.
 */
export function dueReminders(
  metas: readonly EventMeta[],
  settings: Readonly<EventReminderSettings>,
  from: Date,
  to: Date
): EventOccurrence[] {
  if (!settings.isEnabled || settings.remindedKeys.length === 0) return []
  const reminded = new Set(settings.remindedKeys)
  const leadMs = settings.leadMinutes * MS_PER_MINUTE
  const earliestStart = from.getTime() + leadMs
  const latestStart = to.getTime() + leadMs
  return metas
    .flatMap((meta) => occurrencesBetween(meta, new Date(earliestStart), new Date(latestStart + 1)))
    .filter(
      (occurrence) =>
        reminded.has(reminderKey(occurrence.meta.id, occurrence.segmentId)) &&
        occurrence.start.getTime() > earliestStart &&
        occurrence.start.getTime() <= latestStart
    )
    .sort((a, b) => a.start.getTime() - b.start.getTime())
}
