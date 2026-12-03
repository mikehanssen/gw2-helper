import { Backpack, BadgeCheck, Coins, Flame, Gem, House, Shield, Timer, Trophy, Users, Vault } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Route } from '@renderer/navigation/routes.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'

export interface NavItemConfig {
  id: string
  label: string
  icon?: LucideIcon
  route?: Route
  /** Not built yet: rendered muted with a "Soon" pill and not clickable. */
  status: 'ready' | 'soon'
  badge?: string
  children?: readonly NavItemConfig[]
}

export interface NavGroupConfig {
  id: string
  label?: string
  items: readonly NavItemConfig[]
}

/** The sidebar adds tracked achievements as children of this item. */
export const ACHIEVEMENTS_NAV_ID = 'achievements'

const legendaryArmorChildren: NavItemConfig[] = LEGENDARY_SETS.map((set) => ({
  id: set.id,
  label: set.title,
  route: { name: 'goal', setId: set.id },
  status: 'ready'
}))

/** Sidebar structure. A new page or goal is one entry here (goal children come from the set definitions). */
export const NAV_GROUPS: readonly NavGroupConfig[] = [
  {
    id: 'main',
    items: [
      { id: 'home', label: 'Home', icon: House, route: { name: 'home' }, status: 'ready' },
      { id: 'event-timers', label: 'World bosses', icon: Timer, route: { name: 'event-timers' }, status: 'ready' }
    ]
  },
  {
    id: 'goals',
    label: 'Goals',
    items: [
      {
        id: 'legendary-armor',
        label: 'Legendary armor',
        icon: Shield,
        route: legendaryArmorChildren[0]?.route,
        status: 'ready',
        badge: String(legendaryArmorChildren.length),
        children: legendaryArmorChildren
      },
      {
        id: 'dragon-response-missions',
        label: 'Dragon Response Mission',
        icon: Flame,
        route: { name: 'dragon-response-missions' },
        status: 'ready'
      },
      { id: ACHIEVEMENTS_NAV_ID, label: 'Achievements', icon: Trophy, route: { name: 'achievements' }, status: 'ready' }
    ]
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      { id: 'wallet', label: 'Wallet', icon: Coins, route: { name: 'wallet' }, status: 'ready' },
      { id: 'materials', label: 'Materials', icon: Backpack, route: { name: 'materials' }, status: 'ready' },
      {
        id: 'legendary-armory',
        label: 'Legendary Armory',
        icon: Gem,
        route: { name: 'legendary-armory' },
        status: 'ready'
      },
      { id: 'bank', label: 'Bank', icon: Vault, route: { name: 'bank' }, status: 'ready' },
      { id: 'characters', label: 'Characters', icon: Users, route: { name: 'characters' }, status: 'ready' }
    ]
  },
  {
    id: 'third-party',
    label: 'Third-party',
    items: [{ id: 'killproof', label: 'killproof.me', icon: BadgeCheck, route: { name: 'killproof' }, status: 'ready' }]
  }
]
