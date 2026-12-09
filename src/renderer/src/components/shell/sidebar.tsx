import { Check, Gem } from 'lucide-react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { AccountCard } from '@renderer/components/shell/account-card.tsx'
import { useGoalVisibility } from '@renderer/navigation/goal-visibility-context.tsx'
import {
  ACHIEVEMENTS_NAV_ID,
  LEGENDARY_TRINKET_NAV_ITEMS,
  LEGENDARY_TRINKETS_NAV_ID,
  NAV_GROUPS
} from '@renderer/navigation/nav-config.ts'
import type { NavItemConfig } from '@renderer/navigation/nav-config.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useStarredTrinkets } from '@renderer/navigation/starred-trinkets-context.tsx'
import { isSameRoute } from '@renderer/navigation/routes.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { isAchievementDone, tierProgress } from '@shared/achievements.ts'
import { isGoalOwned } from '@shared/legendary/evaluate.ts'
import { TRINKET_IDS } from '@shared/legendary/tracker-types.ts'

function ChildMarker({ isOwned, isActive }: Readonly<{ isOwned: boolean; isActive: boolean }>) {
  if (isOwned) return <Check className="nav-check" size={12} strokeWidth={3} aria-label="Owned" />
  return <span className={isActive ? 'nav-dot nav-dot--active' : 'nav-dot'} aria-hidden="true" />
}

function NavItem({ item, isChild = false }: Readonly<{ item: NavItemConfig; isChild?: boolean }>) {
  const { route, navigate } = useNavigation()
  const Icon = item.icon
  const isActive = item.route !== undefined && isSameRoute(route, item.route)
  const isParentOfActive = item.children?.some((child) => child.route && isSameRoute(route, child.route)) ?? false
  // Pages with sub-routes (e.g. an achievement category) keep their top-level item highlighted.
  const isInSection = !isChild && (item.route?.name === route.name || (item.isSectionActive ?? false))
  const className = ['nav-item', isChild ? 'nav-item--child' : '', isActive || isParentOfActive || isInSection ? 'nav-item--active' : '']
    .filter(Boolean)
    .join(' ')

  if (item.status === 'soon' || !item.route) {
    return (
      <span className="nav-item nav-item--soon" aria-disabled="true">
        {Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
        <span className="nav-item-label" title={item.label}>
          {item.label}
        </span>
        <span className="soon-pill">Soon</span>
      </span>
    )
  }

  const target = item.route
  return (
    <>
      <button
        type="button"
        className={className}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => navigate(target)}
      >
        {isChild ? (
          <ChildMarker isOwned={item.isOwned ?? false} isActive={isActive} />
        ) : (
          Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />
        )}
        <span className="nav-item-label">{item.label}</span>
        {item.badge && <span className="nav-item-badge">{item.badge}</span>}
      </button>
      {item.children?.map((child) => <NavItem key={child.id} item={child} isChild />)}
    </>
  )
}

/** Tracked achievements, with compact progress, become children of the Achievements item. */
function useTrackedNavChildren(): NavItemConfig[] {
  const { index, progressById, tracked } = useAchievements()
  if (!index) return []
  return tracked.trackedIds.flatMap((id) => {
    const achievement = index.achievementsById.get(id)
    if (!achievement) return []
    const { current, max } = tierProgress(achievement, progressById.get(id))
    return {
      id: `achievement-${id}`,
      label: achievement.name,
      route: { name: 'achievements', categoryId: index.categoryIdByAchievementId.get(id), achievementId: id },
      status: 'ready',
      badge: isAchievementDone(progressById.get(id)) ? '✓' : `${Math.min(current, max)}/${max}`
    } satisfies NavItemConfig
  })
}

/** Starred trinkets become children of Legendary trinkets; any trinket's goal page keeps it highlighted. */
function useTrinketsNavOverrides(): Partial<NavItemConfig> {
  const { route } = useNavigation()
  const { starred } = useStarredTrinkets()
  const isTrinketGoal = route.name === 'goal' && (TRINKET_IDS as readonly string[]).includes(route.goalId)
  return {
    isSectionActive: isTrinketGoal,
    badge: starred.length > 0 ? String(starred.length) : undefined,
    children: LEGENDARY_TRINKET_NAV_ITEMS.filter((child) => (starred as readonly string[]).includes(child.id))
  }
}

/** Goal IDs whose finished legendary is already in the account. */
function useOwnedGoalIds(): ReadonlySet<string> {
  const { goals } = useSync()
  return new Set(
    Object.entries(goals)
      .filter(([, { context }]) => isGoalOwned(context.goal, context.weight, context.snapshot, context.slots))
      .map(([goalId]) => goalId)
  )
}

export function Sidebar() {
  const trackedChildren = useTrackedNavChildren()
  const ownedGoalIds = useOwnedGoalIds()
  const trinketsOverrides = useTrinketsNavOverrides()
  const { visibility } = useGoalVisibility()
  const isTracked = (item: NavItemConfig): boolean => item.goalKind === undefined || visibility[item.goalKind]
  const withOwned = (item: NavItemConfig): NavItemConfig =>
    item.children
      ? { ...item, children: item.children.map((child) => ({ ...child, isOwned: ownedGoalIds.has(child.id) })) }
      : item
  const withTracked = (item: NavItemConfig): NavItemConfig => {
    if (item.id === ACHIEVEMENTS_NAV_ID && trackedChildren.length > 0) return { ...item, children: trackedChildren }
    if (item.id === LEGENDARY_TRINKETS_NAV_ID) return withOwned({ ...item, ...trinketsOverrides })
    return withOwned(item)
  }

  return (
    <nav className="sidebar" aria-label="Main">
      <div className="sidebar-brand">
        <span className="sidebar-logo" aria-hidden="true">
          <Gem size={16} strokeWidth={2} />
        </span>
        GW Helper
      </div>
      {NAV_GROUPS.map((group) => (
        <div key={group.id} className="nav-group">
          {group.label && <div className="nav-group-label">{group.label}</div>}
          {group.items.filter(isTracked).map((item) => (
            <NavItem key={item.id} item={withTracked(item)} />
          ))}
        </div>
      ))}
      <div className="sidebar-spacer" />
      <AccountCard />
    </nav>
  )
}
