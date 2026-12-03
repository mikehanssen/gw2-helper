import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useTrackedAchievements } from '@renderer/components/achievements/use-tracked-achievements.ts'
import type { TrackedAchievementsState } from '@renderer/components/achievements/use-tracked-achievements.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/lib/use-account-resource.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { indexCatalog, indexProgress } from '@shared/achievements.ts'
import type {
  AchievementCatalogResponse,
  AchievementProgress,
  AchievementProgressEntry,
  CatalogIndex
} from '@shared/achievements.ts'

interface AchievementsContextValue {
  catalog: AccountResourceState<AchievementCatalogResponse>
  progress: AccountResourceState<AchievementProgress>
  /** Null until the catalog has loaded. */
  index: CatalogIndex | null
  progressById: ReadonlyMap<number, AchievementProgressEntry>
  tracked: TrackedAchievementsState
}

const AchievementsContext = createContext<AchievementsContextValue | null>(null)

const fetchCatalog: AccountResourceFetcher<AchievementCatalogResponse> = ({ force }) =>
  window.gwHelper.achievements.getCatalog({ force })

const fetchProgress: AccountResourceFetcher<AchievementProgress> = (input) =>
  window.gwHelper.achievements.getProgress(input)

/**
 * Loads the (large) catalog and the account's progress only once something needs them:
 * the Achievements and Dragon Response Missions pages, or tracked achievements shown in the sidebar and on Home.
 */
export function AchievementsProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const { route } = useNavigation()
  const tracked = useTrackedAchievements(accountId)
  const isNeeded =
    route.name === 'achievements' || route.name === 'dragon-response-missions' || tracked.trackedIds.length > 0
  const catalog = useAccountResource(accountId, isNeeded, fetchCatalog)
  const progress = useAccountResource(accountId, isNeeded, fetchProgress)
  const index = useMemo(() => (catalog.data ? indexCatalog(catalog.data) : null), [catalog.data])
  const progressById = useMemo(() => indexProgress(progress.data), [progress.data])

  const value = useMemo(
    () => ({ catalog, progress, index, progressById, tracked }),
    [catalog, progress, index, progressById, tracked]
  )
  return <AchievementsContext value={value}>{children}</AchievementsContext>
}

export function useAchievements(): AchievementsContextValue {
  const context = useContext(AchievementsContext)
  if (!context) throw new Error('useAchievements must be used inside <AchievementsProvider>')
  return context
}
