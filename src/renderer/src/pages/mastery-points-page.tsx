import { useDeferredValue, useMemo, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { filterMasteryPoints, groupMasteryPoints, unlockedCount } from '@shared/mastery-points.ts'
import type {
  MasteryPoint,
  MasteryPointSource,
  MasteryPointsOverview,
  MasteryRegion,
  MasteryStatusFilter
} from '@shared/mastery-points.ts'
import { toWikiPagePath } from '@shared/wiki.ts'

const STATUS_OPTIONS: readonly { value: MasteryStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unlocked', label: 'Unlocked' },
  { value: 'missing', label: 'Missing' }
]
const SKELETON_COUNT = 4
const SKELETON_HEIGHT = 120
const WIKI_PAGE_PATH = 'Mastery_point_unlocks'

const fetchOverview: AccountResourceFetcher<MasteryPointsOverview> = (input) =>
  window.gwHelper.masteryPoints.getOverview(input)

function RegionCard({
  region,
  isSelected,
  onSelect
}: Readonly<{ region: MasteryRegion; isSelected: boolean; onSelect: () => void }>) {
  const unlocked = unlockedCount(region.points)
  const total = region.points.length
  return (
    <li>
      <button
        type="button"
        className={isSelected ? 'mastery-region mastery-region--selected' : 'mastery-region'}
        aria-pressed={isSelected}
        onClick={onSelect}
      >
        <span className="mastery-region-name">{region.name}</span>
        <span className="mastery-region-count">
          {unlocked} / {total}
        </span>
        <ProgressBar value={unlocked} max={total} size={4} label={`${region.name}: ${unlocked} of ${total} unlocked`} />
        <span className="faint small">
          {region.earned} earned · {region.spent} spent
        </span>
      </button>
    </li>
  )
}

function SourceLine({ source }: Readonly<{ source: MasteryPointSource }>) {
  const { navigate } = useNavigation()
  return (
    <div className="mastery-source">
      <div className="mastery-source-title">
        <button
          type="button"
          className="link-button"
          onClick={() =>
            navigate({ name: 'achievements', categoryId: source.categoryId ?? undefined, achievementId: source.achievementId })
          }
        >
          {source.name}
        </button>
        <WikiLink path={toWikiPagePath(source.name)} className="faint small" ariaLabel={`Open ${source.name} on the wiki`}>
          Wiki
        </WikiLink>
      </div>
      {source.requirement && <p className="muted small mastery-source-requirement">{source.requirement}</p>}
    </div>
  )
}

function PointRow({ point }: Readonly<{ point: MasteryPoint }>) {
  const hasChoices = point.sources.length > 1
  return (
    <li className={point.isUnlocked ? 'mastery-point mastery-point--unlocked' : 'mastery-point'}>
      <StatusCircle status={point.isUnlocked ? 'done' : 'todo'} />
      <div className="mastery-point-body">
        {hasChoices && <p className="faint small">Any one of:</p>}
        {point.sources.map((source) => (
          <SourceLine key={source.achievementId} source={source} />
        ))}
      </div>
    </li>
  )
}

function RegionPoints({ points }: Readonly<{ points: readonly MasteryPoint[] }>) {
  const groups = useMemo(() => groupMasteryPoints(points), [points])
  const { navigate } = useNavigation()
  return groups.map((group) => {
    const headingId = `mastery-category-${group.categoryName}`
    return (
      <section key={group.categoryName} aria-labelledby={headingId} className="mastery-category">
        <div className="section-head">
          <h2 id={headingId} className="section-label">
            {group.categoryName}
          </h2>
          <span className="faint small">
            {unlockedCount(group.points)} / {group.points.length} unlocked
          </span>
          {group.categoryId !== null && (
            <button
              type="button"
              className="link-button"
              aria-label={`Open ${group.categoryName} in achievements`}
              onClick={() => navigate({ name: 'achievements', categoryId: group.categoryId ?? undefined })}
            >
              View achievements
            </button>
          )}
        </div>
        <ul className="mastery-point-list">
          {group.points.map((point) => (
            <PointRow key={point.masteryId} point={point} />
          ))}
        </ul>
      </section>
    )
  })
}

function MasteryPointsView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: overview, isLoading, error, refresh } = useAccountResource(accountId, true, fetchOverview)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<MasteryStatusFilter>('all')
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const regions = overview?.regions ?? []
  const selectedRegion = regions.find((region) => region.id === selectedRegionId) ?? regions[0] ?? null
  const visible = useMemo(
    () => (selectedRegion ? filterMasteryPoints(selectedRegion.points, { query: deferredQuery, status: statusFilter }) : []),
    [selectedRegion, deferredQuery, statusFilter]
  )
  const allPoints = useMemo(() => regions.flatMap((region) => region.points), [regions])

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Mastery points</h1>
          <p className="muted" aria-live="polite">
            {overview
              ? `${unlockedCount(allPoints)} of ${allPoints.length} mastery points unlocked · updated ${relativeTime(new Date(overview.fetchedAt), now)}`
              : 'Loading your mastery points…'}
          </p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      <LoadError subject="mastery points" error={error} hasData={overview !== null} />
      {overview?.isCatalogStale && (
        <p className="faint small">The achievement list could not be refreshed; newly added mastery points may be missing.</p>
      )}

      {!overview && isLoading && <Skeleton count={SKELETON_COUNT} height={SKELETON_HEIGHT} />}

      {overview && (
        <>
          <ul className="mastery-region-grid" aria-label="Mastery regions">
            {regions.map((region) => (
              <RegionCard
                key={region.id}
                region={region}
                isSelected={region.id === selectedRegion?.id}
                onSelect={() => setSelectedRegionId(region.id)}
              />
            ))}
          </ul>

          <div className="mastery-toolbar">
            <FilterField id="mastery-filter" label="Filter mastery points" value={query} onChange={setQuery} />
            <SegmentedControl label="Show" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} size="small" />
            <WikiLink path={WIKI_PAGE_PATH} className="faint small">
              Mastery point unlocks on the wiki
            </WikiLink>
          </div>

          {visible.length === 0 ? (
            <p className="muted">
              {deferredQuery.trim() !== ''
                ? `No ${selectedRegion?.name ?? ''} mastery point matching “${deferredQuery.trim()}”.`
                : statusFilter === 'unlocked'
                  ? 'No mastery points unlocked in this region yet.'
                  : 'Nothing to show.'}
            </p>
          ) : (
            <RegionPoints points={visible} />
          )}
        </>
      )}
    </div>
  )
}

export function MasteryPointsPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <MasteryPointsView accountId={activeAccount.id} />
}
