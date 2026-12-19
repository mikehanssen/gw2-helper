import { describe, expect, it } from 'vitest'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import {
  DEFAULT_EVENT_REMINDER_SETTINGS,
  dueReminders,
  eventReminderSettingsSchema,
  isKnownReminderKey,
  reminderKey,
  withReminded
} from '@shared/event-timers/event-reminders.ts'

const SVANIR = reminderKey('core-wb', 2)

function utc(time: string): Date {
  return new Date(`2026-12-02T${time}:00Z`)
}

function settings(overrides: Partial<typeof DEFAULT_EVENT_REMINDER_SETTINGS> = {}) {
  return { ...DEFAULT_EVENT_REMINDER_SETTINGS, remindedKeys: [SVANIR], ...overrides }
}

describe('eventReminderSettingsSchema', () => {
  it('test_eventReminderSettingsSchema_emptyObject_appliesDefaults', () => {
    expect(eventReminderSettingsSchema.parse({})).toEqual({ isEnabled: true, leadMinutes: 5, remindedKeys: [] })
  })

  it('test_eventReminderSettingsSchema_leadOutOfRange_rejects', () => {
    expect(eventReminderSettingsSchema.safeParse({ leadMinutes: 31 }).success).toBe(false)
    expect(eventReminderSettingsSchema.safeParse({ leadMinutes: 0 }).success).toBe(false)
  })
})

describe('dueReminders', () => {
  it('test_dueReminders_reminderMomentInWindow_returnsOccurrence', () => {
    // Svanir Shaman Chief spawns at 00:15, so a 5-minute reminder is due at 00:10.
    const due = dueReminders(EVENT_METAS, settings(), utc('00:09'), utc('00:10'))

    expect(due.map((occurrence) => [occurrence.segment.name, occurrence.start])).toEqual([
      ['Svanir Shaman Chief', utc('00:15')]
    ])
  })

  it('test_dueReminders_windowStartsAtReminderMoment_excludesIt', () => {
    expect(dueReminders(EVENT_METAS, settings(), utc('00:10'), utc('00:11'))).toEqual([])
  })

  it('test_dueReminders_longerLead_shiftsReminderMoment', () => {
    const fifteenMinutes = settings({ leadMinutes: 15 })

    expect(dueReminders(EVENT_METAS, fifteenMinutes, utc('00:09'), utc('00:10'))).toEqual([])
    expect(dueReminders(EVENT_METAS, fifteenMinutes, new Date('2026-12-01T23:59:00Z'), utc('00:00'))).toHaveLength(1)
  })

  it('test_dueReminders_disabledOrNotReminded_returnsNothing', () => {
    expect(dueReminders(EVENT_METAS, settings({ isEnabled: false }), utc('00:09'), utc('00:10'))).toEqual([])
    expect(dueReminders(EVENT_METAS, settings({ remindedKeys: [] }), utc('00:09'), utc('00:10'))).toEqual([])
  })
})

describe('withReminded', () => {
  it('test_withReminded_addAndRemove_keepsKeysUnique', () => {
    const added = withReminded(withReminded(DEFAULT_EVENT_REMINDER_SETTINGS, SVANIR, true), SVANIR, true)

    expect(added.remindedKeys).toEqual([SVANIR])
    expect(withReminded(added, SVANIR, false).remindedKeys).toEqual([])
  })
})

describe('isKnownReminderKey', () => {
  it('test_isKnownReminderKey_knownAndUnknown', () => {
    expect(isKnownReminderKey(EVENT_METAS, SVANIR)).toBe(true)
    expect(isKnownReminderKey(EVENT_METAS, 'core-wb:99')).toBe(false)
  })
})
