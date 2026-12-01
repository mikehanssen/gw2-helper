import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { AchievementGroupNav } from '@renderer/components/achievements/achievement-group-nav.tsx'
import { AchievementRow, achievementRowId } from '@renderer/components/achievements/achievement-row.tsx'
import { AchievementAccountSummary, AchievementCategoryHeader } from '@renderer/components/achievements/achievement-summary.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import {
  ACHIEVEMENT_SEARCH_LIMIT,
  categoryAchievements,
  isAchievementDone,
  searchAchievements,
  summarizeAccount,
  summarizeAchievements
} from '@shared/achievements.ts'
import type { Achievement, AchievementProgressEntry, CatalogIndex } from '@shared/achievements.ts'

type ShowFilter = 'all' | 'open'

const SHOW_OPTIONS: readonly { value: ShowFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Not completed' }
]

interface AchievementsPageProps {
  categoryId?: number
  achievementId?: number
}

function resolveCategoryId(index: Readonly<CatalogIndex>, categoryId?: number, achievementId?: number): number | null {
  if (categoryId !== undefined && index.categoriesById.has(categoryId)) return categoryId
  if (achievementId !== undefined) return index.categoryIdByAchievementId.get(achievementId) ?? null
  return index.groups[0]?.categoryIds[0] ?? null
}

interface AchievementListProps {
  achievements: readonly Achievement[]
  index: CatalogIndex
  progressById: ReadonlyMap<number, AchievementProgressEntry>
  highlightedId?: number
  isSearch: boolean
}

function AchievementList({ achievements, index, progressById, highlightedId, isSearch }: Readonly<AchievementListProps>) {
  return (
    <ul className="achievement-list">
      {achievements.map((achievement) => {
        const category = index.categoriesById.get(index.categoryIdByAchievementId.get(achievement.id) ?? -1)
        return (
          <AchievementRow
            key={achievement.id}
            achievement={achievement}
            entry={progressById.get(achievement.id)}
            fallbackIcon={category?.icon ?? null}
            categoryName={isSearch ? category?.name : undefined}
            isHighlighted={achievement.id === highlightedId}
          />
        )
      })}
    </ul>
  )
}

export function AchievementsPage({ categoryId, achievementId }: Readonly<AchievementsPageProps>) {
  const { catalog, progress, index, progressById, tracked } = useAchievements()
  const { navigate } = useNavigation()
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<ShowFilter>('all')
  const now = useNow()

  const selectedCategoryId = index ? resolveCategoryId(index, categoryId, achievementId) : null
  const selectedCategory = selectedCategoryId === null ? undefined : index?.categoriesById.get(selectedCategoryId)
  const accountSummary = useMemo(() => (index ? summarizeAccount(index, progress.data) : null), [index, progress.data])
  const isSearching = query.trim() !== ''
  const listed = useMemo(() => {
    if (!index) return []
    const source = isSearching
      ? searchAchievements(index, query)
      : selectedCategoryId === null
        ? []
        : categoryAchievements(index, selectedCategoryId)
    return show === 'open' ? source.filter((achievement) => !isAchievementDone(progressById.get(achievement.id))) : source
  }, [index, isSearching, query, selectedCategoryId, show, progressById])
  const categorySummary = useMemo(
    () => (index && selectedCategoryId !== null ? summarizeAchievements(categoryAchievements(index, selectedCategoryId), progressById) : null),
    [index, selectedCategoryId, progressById]
  )

  // Bring a row opened from Home or the sidebar into view once its category has rendered.
  useEffect(() => {
    if (achievementId === undefined || !index) return
    document.getElementById(achievementRowId(achievementId))?.scrollIntoView({ block: 'center' })
  }, [achievementId, index])

  const isLoading = catalog.isLoading || progress.isLoading
  // Only progress: the catalog refreshes itself daily and a forced download is ~40 requests.
  const refresh = progress.refresh

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Achievements</h1>
          <p className="muted">
            {progress.data
              ? `Progress updated ${relativeTime(new Date(progress.data.fetchedAt), now)}`
              : 'Every achievement with your account progress.'}
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={isLoading}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      {catalog.error && (
        <p className="error-text" role="alert">
          Could not load achievements: {catalog.error}
        </p>
      )}
      {progress.error && (
        <p className="error-text" role="alert">
          Could not load your achievement progress: {progress.error}
        </p>
      )}
      {tracked.error && (
        <p className="error-text" role="alert">
          Could not save tracking: {tracked.error}
        </p>
      )}
      {catalog.data?.isStale && (
        <p className="muted small" role="status">
          Showing achievement definitions from {relativeTime(new Date(catalog.data.fetchedAt), now)}; the latest list could not be
          downloaded.
        </p>
      )}

      {accountSummary && <AchievementAccountSummary summary={accountSummary} />}

      {!index ? (
        catalog.error ? null : (
          <div aria-busy="true">
            <p className="muted">Loading about 8,000 achievements. This takes a few seconds the first time.</p>
            <Skeleton count={6} height={72} />
          </div>
        )
      ) : (
        <div className="achievements-layout">
          <AchievementGroupNav
            index={index}
            progressById={progressById}
            selectedCategoryId={isSearching ? null : selectedCategoryId}
            onSelect={(id) => {
              setQuery('')
              navigate({ name: 'achievements', categoryId: id })
            }}
          />
          <section className="achievements-main" aria-label="Achievements">
            <div className="wallet-toolbar">
              <div className="search-field wallet-search">
                <Search size={16} strokeWidth={2} aria-hidden="true" />
                <label htmlFor="achievement-search" className="visually-hidden">
                  Search all achievements
                </label>
                <input
                  id="achievement-search"
                  type="search"
                  placeholder="Search all achievements…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <SegmentedControl label="Show" options={SHOW_OPTIONS} value={show} onChange={setShow} size="small" />
            </div>

            {isSearching ? (
              <p className="muted small">
                {listed.length >= ACHIEVEMENT_SEARCH_LIMIT
                  ? `Showing the first ${ACHIEVEMENT_SEARCH_LIMIT} matches. Refine your search to narrow it down.`
                  : `${listed.length} matching “${query.trim()}”`}
              </p>
            ) : (
              selectedCategory &&
              categorySummary && (
                <AchievementCategoryHeader
                  name={selectedCategory.name}
                  icon={selectedCategory.icon}
                  description={selectedCategory.description}
                  summary={categorySummary}
                />
              )
            )}

            {listed.length === 0 ? (
              <p className="muted">{show === 'open' ? 'Everything here is completed.' : 'No achievements to show.'}</p>
            ) : (
              <AchievementList
                achievements={listed}
                index={index}
                progressById={progressById}
                highlightedId={achievementId}
                isSearch={isSearching}
              />
            )}
          </section>
        </div>
      )}
    </div>
  )
}
