import { describe, expect, it, vi } from 'vitest'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import { DEFAULT_EVENT_REMINDER_SETTINGS, reminderKey } from '@shared/event-timers/event-reminders.ts'
import type { EventReminderSettings } from '@shared/event-timers/event-reminders.ts'
import type { EventOccurrence } from '@shared/event-timers/event-schedule.ts'
import type { EventReminderRepository } from '@main/event-reminders/event-reminder-repository.ts'
import { UnknownReminderEventError, createEventReminderService } from '@main/event-reminders/event-reminder-service.ts'

const SVANIR = reminderKey('core-wb', 2)

function buildRepository(initial: EventReminderSettings): EventReminderRepository {
  let settings = initial
  return {
    find: async () => settings,
    update: async (updater) => {
      settings = updater(settings)
      return settings
    }
  }
}

function buildService(options: Readonly<{ settings?: Partial<EventReminderSettings>; lootedIds?: string[] }> = {}) {
  let now = new Date('2026-12-02T00:09:00Z')
  let tick: (() => void) | null = null
  const notify = vi.fn<(occurrence: EventOccurrence) => void>()
  const service = createEventReminderService({
    repository: buildRepository({ ...DEFAULT_EVENT_REMINDER_SETTINGS, remindedKeys: [SVANIR], ...options.settings }),
    metas: EVENT_METAS,
    notify,
    getLootedIds: async () => new Set(options.lootedIds ?? []),
    now: () => now,
    setInterval: (callback) => {
      tick = callback
      return 1 as unknown as ReturnType<typeof setInterval>
    },
    clearInterval: () => {
      tick = null
    }
  })
  /** Moves the clock and runs one scheduler tick, waiting for its async work. */
  const advanceTo = async (time: string) => {
    now = new Date(`2026-12-02T${time}Z`)
    tick?.()
    await new Promise((resolve) => setImmediate(resolve))
  }
  return { service, notify, advanceTo, hasTimer: () => tick !== null }
}

describe('createEventReminderService', () => {
  it('test_tick_reminderMomentPassed_notifiesOnce', async () => {
    const { service, notify, advanceTo } = buildService()
    service.start()

    await advanceTo('00:10:00')
    await advanceTo('00:10:30')

    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify.mock.calls[0]?.[0].segment.name).toBe('Svanir Shaman Chief')
  })

  it('test_tick_lootedToday_skipsNotification', async () => {
    const { service, notify, advanceTo } = buildService({ lootedIds: ['svanir_shaman_chief'] })
    service.start()

    await advanceTo('00:10:00')

    expect(notify).not.toHaveBeenCalled()
  })

  it('test_tick_remindersDisabled_skipsNotification', async () => {
    const { service, notify, advanceTo } = buildService({ settings: { isEnabled: false } })
    service.start()

    await advanceTo('00:10:00')

    expect(notify).not.toHaveBeenCalled()
  })

  it('test_stop_clearsTimer', () => {
    const { service, hasTimer } = buildService()
    service.start()

    service.stop()

    expect(hasTimer()).toBe(false)
  })

  it('test_setReminded_knownKey_updatesSettings', async () => {
    const { service } = buildService({ settings: { remindedKeys: [] } })

    await expect(service.setReminded(SVANIR, true)).resolves.toMatchObject({ remindedKeys: [SVANIR] })
  })

  it('test_setReminded_unknownKey_throws', async () => {
    const { service } = buildService()

    await expect(service.setReminded('core-wb:99', true)).rejects.toBeInstanceOf(UnknownReminderEventError)
  })
})
