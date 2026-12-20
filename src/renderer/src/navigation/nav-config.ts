import {
  Backpack,
  BadgeCheck,
  Cat,
  Coins,
  Flame,
  Gem,
  GraduationCap,
  Hammer,
  History,
  House,
  Link,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Turtle,
  Users,
  Vault
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { GoalKind } from '@renderer/navigation/goal-visibility.ts'
import type { Route } from '@renderer/navigation/routes.ts'
import { MOUNT_GOALS } from '@shared/legendary/mounts/index.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'
import type { LegendaryGoal } from '@shared/legendary/tracker-types.ts'

export interface NavItemConfig {
  id: string
  label: string
  icon?: LucideIcon
  route?: Route
  /** Not built yet: rendered muted with a "Soon" pill and not clickable. */
  status: 'ready' | 'soon'
  badge?: string
  /** Child items only: the goal is already in the account, shown as a check instead of a dot. */
  isOwned?: boolean
  /** Legendary goal parents only: hidden from the sidebar when tracking for this kind is turned off. */
  goalKind?: GoalKind
  /** Keeps the item highlighted on related routes that aren't its own or a child's. */
  isSectionActive?: boolean
  children?: readonly NavItemConfig[]
}

export interface NavGroupConfig {
  id: string
  label?: string
  items: readonly NavItemConfig[]
}

/** The sidebar adds tracked achievements as children of this item. */
export const ACHIEVEMENTS_NAV_ID = 'achievements'
/** The sidebar adds starred trinkets as children of this item. */
export const LEGENDARY_TRINKETS_NAV_ID = 'legendary-trinkets'

function goalNavItem(goal: LegendaryGoal): NavItemConfig {
  return { id: goal.id, label: goal.title, route: { name: 'goal', goalId: goal.id }, status: 'ready' }
}

const legendaryArmorChildren: NavItemConfig[] = LEGENDARY_SETS.map(goalNavItem)
const mountChildren: NavItemConfig[] = MOUNT_GOALS.map(goalNavItem)
export const LEGENDARY_TRINKET_NAV_ITEMS: readonly NavItemConfig[] = LEGENDARY_TRINKETS.map(goalNavItem)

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
        goalKind: 'armor',
        route: legendaryArmorChildren[0]?.route,
        status: 'ready',
        badge: String(legendaryArmorChildren.length),
        children: legendaryArmorChildren
      },
      {
        id: LEGENDARY_TRINKETS_NAV_ID,
        label: 'Legendary trinkets',
        icon: Sparkles,
        goalKind: 'trinket',
        route: { name: 'legendary-trinkets' },
        status: 'ready'
      },
      {
        id: 'mounts',
        label: 'Mounts',
        icon: Turtle,
        goalKind: 'mount',
        route: mountChildren[0]?.route,
        status: 'ready',
        badge: String(mountChildren.length),
        children: mountChildren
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
      {
        id: 'play-sessions',
        label: 'Play sessions',
        icon: History,
        route: { name: 'play-sessions' },
        status: 'ready'
      },
      { id: 'materials', label: 'Materials', icon: Backpack, route: { name: 'materials' }, status: 'ready' },
      {
        id: 'crafting-calculator',
        label: 'Crafting calculator',
        icon: Hammer,
        route: { name: 'crafting-calculator' },
        status: 'ready'
      },
      {
        id: 'legendary-armory',
        label: 'Legendary Armory',
        icon: Gem,
        route: { name: 'legendary-armory' },
        status: 'ready'
      },
      {
        id: 'mastery-points',
        label: 'Mastery points',
        icon: GraduationCap,
        route: { name: 'mastery-points' },
        status: 'ready'
      },
      { id: 'bank', label: 'Bank', icon: Vault, route: { name: 'bank' }, status: 'ready' },
      { id: 'minis', label: 'Miniatures', icon: Cat, route: { name: 'minis' }, status: 'ready' },
      { id: 'characters', label: 'Characters', icon: Users, route: { name: 'characters' }, status: 'ready' }
    ]
  },
  {
    id: 'third-party',
    label: 'Third-party',
    items: [
      { id: 'killproof', label: 'killproof.me', icon: BadgeCheck, route: { name: 'killproof' }, status: 'ready' },
      { id: 'combat-logs', label: 'Combat logs', icon: Swords, route: { name: 'combat-logs' }, status: 'ready' },
      { id: 'useful-links', label: 'Useful links', icon: Link, route: { name: 'useful-links' }, status: 'ready' }
    ]
  }
]
