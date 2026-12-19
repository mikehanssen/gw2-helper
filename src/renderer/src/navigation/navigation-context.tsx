import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { HOME_ROUTE, routeAfterAccountSwitch } from '@renderer/navigation/routes.ts'
import type { Route } from '@renderer/navigation/routes.ts'

interface NavigationContextValue {
  route: Route
  navigate: (route: Route) => void
}

const NavigationContext = createContext<NavigationContextValue | null>(null)

interface NavigationProviderProps {
  /** Switching account keeps the current page, minus anything specific to the previous account. */
  accountId: string
  children: ReactNode
}

/** In-app routing: the window has a single document, so a typed route state is all that's needed. */
export function NavigationProvider({ accountId, children }: Readonly<NavigationProviderProps>) {
  const [route, setRoute] = useState<Route>(HOME_ROUTE)
  const [routeAccountId, setRouteAccountId] = useState(accountId)
  if (routeAccountId !== accountId) {
    setRouteAccountId(accountId)
    setRoute(routeAfterAccountSwitch(route))
  }
  const value = useMemo(() => ({ route, navigate: setRoute }), [route])
  return <NavigationContext value={value}>{children}</NavigationContext>
}

export function useNavigation(): NavigationContextValue {
  const context = useContext(NavigationContext)
  if (!context) throw new Error('useNavigation must be used inside <NavigationProvider>')
  return context
}
