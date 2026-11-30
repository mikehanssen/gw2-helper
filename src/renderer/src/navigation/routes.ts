import type { SetId } from '@shared/legendary/tracker-types.ts'

export type SettingsTab = 'accounts' | 'sync' | 'appearance'

export type Route =
  | { name: 'home' }
  | { name: 'goal'; setId: SetId }
  | { name: 'wallet' }
  | { name: 'materials' }
  | { name: 'settings'; tab: SettingsTab }

export const HOME_ROUTE: Route = { name: 'home' }

export function isSameRoute(a: Route, b: Route): boolean {
  if (a.name !== b.name) return false
  if (a.name === 'goal' && b.name === 'goal') return a.setId === b.setId
  if (a.name === 'settings' && b.name === 'settings') return a.tab === b.tab
  return true
}
