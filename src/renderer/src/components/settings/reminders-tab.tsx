import { useState } from 'react'
import { useEventReminders } from '@renderer/event-timers/event-reminder-context.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import {
  MAX_REMINDER_LEAD_MINUTES,
  MIN_REMINDER_LEAD_MINUTES,
  reminderLeadMinutesSchema
} from '@shared/event-timers/event-reminders.ts'

const OS_HELP: Readonly<Record<string, string>> = {
  darwin: 'If no notifications appear, allow them in System Settings › Notifications › GW Helper.',
  win32: 'If no notifications appear, allow them in Settings › System › Notifications for GW Helper.'
}
const DEFAULT_OS_HELP = "If no notifications appear, allow them for GW Helper in your system's notification settings."

/** Saves on blur or Enter so typing "15" doesn't first save "1". */
function LeadMinutesField({ value, onSave }: Readonly<{ value: number; onSave: (leadMinutes: number) => void }>) {
  const [draft, setDraft] = useState(String(value))
  const parsed = reminderLeadMinutesSchema.safeParse(Number(draft))
  const commit = () => {
    if (parsed.success && parsed.data !== value) onSave(parsed.data)
    if (!parsed.success) setDraft(String(value))
  }
  return (
    <label className="reminder-lead-field">
      Remind me
      <input
        type="number"
        min={MIN_REMINDER_LEAD_MINUTES}
        max={MAX_REMINDER_LEAD_MINUTES}
        value={draft}
        aria-invalid={!parsed.success}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
        }}
      />
      minutes before an event starts
    </label>
  )
}

export function RemindersTab() {
  const { resource, remindedKeys, setEnabled, setLeadMinutes } = useEventReminders()
  const { navigate } = useNavigation()
  const state = resource.data
  if (!state) {
    return resource.error ? (
      <p className="error-text" role="alert">
        Could not load reminder settings: {resource.error}
      </p>
    ) : (
      <p className="muted">Loading…</p>
    )
  }

  const { settings } = state
  return (
    <section aria-labelledby="event-reminders" className="settings-section">
      <h2 id="event-reminders" className="section-label">
        World boss reminders
      </h2>
      <div className="card card--padded goal-settings-card">
        <label className="update-settings-option">
          <input type="checkbox" checked={settings.isEnabled} onChange={(event) => setEnabled(event.target.checked)} />
          Show desktop reminders
        </label>
        {/* Keyed so a saved value resets the draft. */}
        <LeadMinutesField key={settings.leadMinutes} value={settings.leadMinutes} onSave={setLeadMinutes} />
        <p className="muted">
          {remindedKeys.size === 0 ? 'No events have a reminder yet. ' : `${remindedKeys.size} events have a reminder. `}
          Choose them with the bells on{' '}
          <button type="button" className="link-button" onClick={() => navigate({ name: 'event-timers' })}>
            World bosses
          </button>
          . Reminders only fire while GW Helper is running, and skip bosses and chests you already looted today.
        </p>
        <p className="muted">
          {state.isSupported
            ? (OS_HELP[window.gwHelper.platform] ?? DEFAULT_OS_HELP)
            : 'This system does not support desktop notifications, so reminders cannot be shown.'}
        </p>
        {resource.actionError && (
          <p className="error-text" role="alert">
            {resource.actionError}
          </p>
        )}
      </div>
    </section>
  )
}
