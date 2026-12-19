import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { readStoredHideLooted, storeHideLooted } from '@renderer/event-timers/hide-looted.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/lib/use-account-resource.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { DailyLoot } from '@shared/event-timers/event-loot.ts'

const EMPTY_LOOTED: ReadonlySet<string> = new Set()

interface EventLootContextValue {
  loot: AccountResourceState<DailyLoot>
  lootedIds: ReadonlySet<string>
  isHidingLooted: boolean
  setHidingLooted: (isHidden: boolean) => void
  /** Home calls this while its widget is shown, so the data loads there too. */
  requestLoad: () => void
}

const EventLootContext = createContext<EventLootContextValue | null>(null)

const fetchDailyLoot: AccountResourceFetcher<DailyLoot> = (input) => window.gwHelper.eventLoot.getDaily(input)

/**
 * Today's looted world bosses and meta chests, shared by the World bosses page, the top bar and Home. Loads only once
 * something needs it: the World bosses page, the Home widget, or the top bar while looted bosses are hidden.
 */
export function EventLootProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const [isHidingLooted, setIsHidingLooted] = useState(readStoredHideLooted)
  const [isRequested, setIsRequested] = useState(false)
  const { route } = useNavigation()
  const isNeeded = isRequested || isHidingLooted || route.name === 'event-timers'
  const loot = useAccountResource(accountId, isNeeded, fetchDailyLoot)
  const lootedIds = useMemo(() => (loot.data ? new Set(loot.data.lootedIds) : EMPTY_LOOTED), [loot.data])

  const setHidingLooted = useCallback((isHidden: boolean) => {
    storeHideLooted(isHidden)
    setIsHidingLooted(isHidden)
  }, [])
  const requestLoad = useCallback(() => setIsRequested(true), [])

  const value = useMemo<EventLootContextValue>(
    () => ({ loot, lootedIds, isHidingLooted, setHidingLooted, requestLoad }),
    [loot, lootedIds, isHidingLooted, setHidingLooted, requestLoad]
  )

  return <EventLootContext value={value}>{children}</EventLootContext>
}

export function useEventLoot(): EventLootContextValue {
  const context = useContext(EventLootContext)
  if (!context) throw new Error('useEventLoot must be used inside <EventLootProvider>')
  return context
}
