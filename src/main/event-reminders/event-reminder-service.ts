import { dueReminders, isKnownReminderKey, withReminded } from '@shared/event-timers/event-reminders.ts'
import type { EventReminderSettings } from '@shared/event-timers/event-reminders.ts'
import { isSegmentLooted } from '@shared/event-timers/event-loot.ts'
import type { EventMeta, EventOccurrence } from '@shared/event-timers/event-schedule.ts'
import type { EventReminderRepository } from '@main/event-reminders/event-reminder-repository.ts'
import { logger } from '@main/logger.ts'

/** Well inside a minute, so a reminder fires at most half a minute late. */
const TICK_MS = 30_000

export interface EventReminderService {
  start: () => void
  stop: () => void
  getSettings: () => Promise<EventReminderSettings>
  setEnabled: (isEnabled: boolean) => Promise<EventReminderSettings>
  setLeadMinutes: (leadMinutes: number) => Promise<EventReminderSettings>
  setReminded: (key: string, isReminded: boolean) => Promise<EventReminderSettings>
}

interface EventReminderServiceDeps {
  repository: EventReminderRepository
  metas: readonly EventMeta[]
  notify: (occurrence: EventOccurrence) => void
  /** World bosses and meta chests looted today on the account in use; those events don't ring. */
  getLootedIds: () => Promise<ReadonlySet<string>>
  now?: () => Date
  setInterval?: (callback: () => void, ms: number) => ReturnType<typeof setInterval>
  clearInterval?: (timer: ReturnType<typeof setInterval>) => void
}

export class UnknownReminderEventError extends Error {
  constructor() {
    super('That event is not on the timer.')
    this.name = 'UnknownReminderEventError'
  }
}

/** Rings reminded events while the app runs; each tick covers the time since the previous one, so none is missed. */
export function createEventReminderService({
  repository,
  metas,
  notify,
  getLootedIds,
  now = () => new Date(),
  setInterval: schedule = setInterval,
  clearInterval: unschedule = clearInterval
}: Readonly<EventReminderServiceDeps>): EventReminderService {
  let timer: ReturnType<typeof setInterval> | null = null
  let lastTick = now()

  async function tick(): Promise<void> {
    const from = lastTick
    const to = now()
    lastTick = to
    const due = dueReminders(metas, await repository.find(), from, to)
    if (due.length === 0) return
    const lootedIds = await getLootedIds()
    for (const occurrence of due) {
      if (!isSegmentLooted(occurrence.segment, lootedIds)) notify(occurrence)
    }
  }

  return {
    start: () => {
      if (timer !== null) return
      lastTick = now()
      timer = schedule(() => {
        tick().catch((error: unknown) => logger.warn('Event reminder check failed', error))
      }, TICK_MS)
    },
    stop: () => {
      if (timer !== null) unschedule(timer)
      timer = null
    },
    getSettings: () => repository.find(),
    setEnabled: (isEnabled) => repository.update((current) => ({ ...current, isEnabled })),
    setLeadMinutes: (leadMinutes) => repository.update((current) => ({ ...current, leadMinutes })),
    setReminded: async (key, isReminded) => {
      if (!isKnownReminderKey(metas, key)) throw new UnknownReminderEventError()
      return repository.update((current) => withReminded(current, key, isReminded))
    }
  }
}
