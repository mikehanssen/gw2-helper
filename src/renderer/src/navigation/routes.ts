import type { CharacterSection } from '@shared/characters.ts'
import type { GoalId } from '@shared/legendary/tracker-types.ts'

export type SettingsTab = 'accounts' | 'appearance' | 'goals' | 'arcdps' | 'updates'

export type Route =
  | { name: 'home' }
  | { name: 'event-timers' }
  | { name: 'goal'; goalId: GoalId }
  | { name: 'legendary-trinkets' }
  | { name: 'dragon-response-missions' }
  | { name: 'wallet' }
  | { name: 'play-sessions' }
  | { name: 'minis' }
  | { name: 'materials' }
  | { name: 'legendary-armory' }
  | { name: 'mastery-points' }
  | { name: 'bank' }
  | { name: 'killproof' }
  /** Without `uploadId` the page lists local combat logs; with it, that upload's dps.report summary. */
  | { name: 'combat-logs'; uploadId?: string }
  /** Without `categoryId` the page opens the first category; `achievementId` highlights a row. */
  | { name: 'achievements'; categoryId?: number; achievementId?: number }
  /** Without `characterName` the page lists every character; with it, that character's `section` (default equipment). */
  | { name: 'characters'; characterName?: string; section?: CharacterSection }
  | { name: 'settings'; tab: SettingsTab }

export const HOME_ROUTE: Route = { name: 'home' }

export function isSameRoute(a: Route, b: Route): boolean {
  if (a.name !== b.name) return false
  if (a.name === 'goal' && b.name === 'goal') return a.goalId === b.goalId
  if (a.name === 'settings' && b.name === 'settings') return a.tab === b.tab
  if (a.name === 'combat-logs' && b.name === 'combat-logs') return a.uploadId === b.uploadId
  if (a.name === 'characters' && b.name === 'characters') {
    return a.characterName === b.characterName && a.section === b.section
  }
  if (a.name === 'achievements' && b.name === 'achievements') {
    return a.categoryId === b.categoryId && a.achievementId === b.achievementId
  }
  return true
}
