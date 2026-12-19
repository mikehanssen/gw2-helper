import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '@renderer/components/ui/toast.tsx'
import { useIpcResource } from '@renderer/lib/use-ipc-resource.ts'
import type { IpcResourceState } from '@renderer/lib/use-ipc-resource.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { EventReminderState } from '@shared/event-timers/event-reminders.ts'

const EMPTY_KEYS: ReadonlySet<string> = new Set()

interface EventReminderContextValue {
  resource: IpcResourceState<EventReminderState>
  remindedKeys: ReadonlySet<string>
  setReminded: (key: string, isReminded: boolean) => void
  setEnabled: (isEnabled: boolean) => void
  setLeadMinutes: (leadMinutes: number) => void
}

const EventReminderContext = createContext<EventReminderContextValue | null>(null)

const fetchState = () => window.gwHelper.eventReminders.getState()

function toastMessage(eventName: string, isWaypointCopied: boolean): string {
  return isWaypointCopied ? `Waypoint for ${eventName} copied to the clipboard.` : `${eventName} is starting soon.`
}

/** App-wide reminder choices; also opens the World bosses page when a reminder notification is clicked. */
export function EventReminderProvider({ children }: Readonly<{ children: ReactNode }>) {
  const resource = useIpcResource(fetchState)
  const { run } = resource
  const { navigate } = useNavigation()
  const [toast, setToast] = useState<string | null>(null)

  useEffect(
    () =>
      window.gwHelper.eventReminders.onOpened(({ eventName, isWaypointCopied }) => {
        navigate({ name: 'event-timers' })
        setToast(toastMessage(eventName, isWaypointCopied))
      }),
    [navigate]
  )

  const dismissToast = useCallback(() => setToast(null), [])
  const remindedKeys = useMemo(
    () => (resource.data ? new Set(resource.data.settings.remindedKeys) : EMPTY_KEYS),
    [resource.data]
  )
  const setReminded = useCallback(
    (key: string, isReminded: boolean) => void run(() => window.gwHelper.eventReminders.setReminded({ key, isReminded })),
    [run]
  )
  const setEnabled = useCallback(
    (isEnabled: boolean) => void run(() => window.gwHelper.eventReminders.setEnabled(isEnabled)),
    [run]
  )
  const setLeadMinutes = useCallback(
    (leadMinutes: number) => void run(() => window.gwHelper.eventReminders.setLeadMinutes(leadMinutes)),
    [run]
  )

  const value = useMemo<EventReminderContextValue>(
    () => ({ resource, remindedKeys, setReminded, setEnabled, setLeadMinutes }),
    [resource, remindedKeys, setReminded, setEnabled, setLeadMinutes]
  )

  return (
    <EventReminderContext value={value}>
      {children}
      {toast && <Toast message={toast} onDismiss={dismissToast} />}
    </EventReminderContext>
  )
}

export function useEventReminders(): EventReminderContextValue {
  const context = useContext(EventReminderContext)
  if (!context) throw new Error('useEventReminders must be used inside <EventReminderProvider>')
  return context
}
