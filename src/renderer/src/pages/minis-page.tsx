import { useDeferredValue, useMemo, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { formatAmount, formatGold } from '@renderer/lib/format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { cheapestCost, filterMinis, goldCostToComplete, goldToComplete, groupMinisBySource } from '@shared/minis.ts'
import type {
  MiniCost,
  MiniCostMethod,
  MiniOverview,
  MiniSort,
  MiniSource,
  MiniSourceGroup,
  MiniStatusFilter,
  Miniature
} from '@shared/minis.ts'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

const STATUS_OPTIONS: readonly { value: MiniStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unlocked', label: 'Unlocked' },
  { value: 'locked', label: 'Locked' }
]

const SORT_OPTIONS: readonly { value: MiniSort; label: string }[] = [
  { value: 'price', label: 'Price' },
  { value: 'game', label: 'Game order' },
  { value: 'name', label: 'Name' }
]

const SOURCE_COPY: Readonly<Record<MiniSource, { title: string; description: string }>> = {
  earned: {
    title: 'Achievements & currencies',
    description:
      'Earned in game: achievements, collections, karma, map currencies and other rewards. Costs show the cheapest known vendor or Mystic Forge route, with tradable ingredients at Trading Post prices.'
  },
  gems: { title: 'Gem Store', description: 'Sold for gems in the Gem Store or Black Lion Chests; not tradable.' },
  gold: { title: 'Trading Post', description: 'Tradable: buy them with gold on the Trading Post.' }
}

const COST_METHOD_LABELS: Readonly<Record<MiniCostMethod, string>> = { vendor: 'Vendor', forge: 'Mystic Forge' }

const ICON_SIZE = 56
const SKELETON_COUNT = 40

const fetchOverview: AccountResourceFetcher<MiniOverview> = (input) => window.gwHelper.minis.getOverview(input)

/** "1g 0s + 10,500 Karma": the gold part first, then every non-gold part. */
function formatCost(cost: Readonly<MiniCost>): string {
  const gold = cost.copper > 0 || cost.other.length === 0 ? [formatGold(cost.copper)] : []
  return [...gold, ...cost.other.map((part) => `${formatAmount(part.amount)} ${part.name}`)].join(' + ')
}

/** Trading Post price for tradable minis; the cheapest known vendor or forge cost for earned ones. */
function priceLabel(mini: Miniature): string | null {
  if (mini.source === 'gold') return mini.price === null ? 'No sellers' : formatGold(mini.price)
  if (mini.source !== 'earned') return null
  const cheapest = cheapestCost(mini.costs)
  return cheapest === null ? null : formatCost(cheapest)
}

/** Every way to get the mini, one per line, for the tooltip. */
function costBreakdown(mini: Miniature): string {
  if (mini.source !== 'earned' || mini.costs.length === 0) return ''
  return mini.costs.map((cost) => `\n${COST_METHOD_LABELS[cost.method]}: ${formatCost(cost)}`).join('')
}

function MiniTile({ mini }: Readonly<{ mini: Miniature }>) {
  const { open } = useWiki()
  const status = mini.isUnlocked ? 'unlocked' : 'locked'
  const price = priceLabel(mini)
  const details = price === null ? status : `${status}, ${price}`
  return (
    <li className="mini-cell">
      <button
        type="button"
        className={mini.isUnlocked ? 'mini-tile' : 'mini-tile mini-tile--locked'}
        title={`${mini.name} (${details})${costBreakdown(mini)}`}
        aria-label={`${mini.name}, ${details}. Open on the wiki`}
        onClick={() => open(toWikiUrl(toWikiPagePath(mini.name)))}
      >
        <img src={mini.icon} alt="" width={ICON_SIZE} height={ICON_SIZE} loading="lazy" />
      </button>
      {price !== null && (
        <span className="mini-price" aria-hidden="true">
          {price}
        </span>
      )}
    </li>
  )
}

function remainingGold(group: Readonly<MiniSourceGroup>): number {
  if (group.source === 'gold') return goldToComplete(group.minis)
  if (group.source === 'earned') return goldCostToComplete(group.minis)
  return 0
}

interface SourceSectionProps {
  /** Every mini of this source, for the totals. */
  all: MiniSourceGroup
  /** The minis left after filtering, in display order. */
  visible: readonly Miniature[]
}

function SourceSection({ all, visible }: Readonly<SourceSectionProps>) {
  const copy = SOURCE_COPY[all.source]
  const headingId = `minis-source-${all.source}`
  const unlocked = all.minis.filter((mini) => mini.isUnlocked).length
  const remainingCost = remainingGold(all)
  return (
    <section aria-labelledby={headingId} className="minis-section">
      <div className="section-head">
        <h2 id={headingId} className="section-label">
          {copy.title}
        </h2>
        <span className="faint small">
          {unlocked} / {all.minis.length} unlocked
          {remainingCost > 0 &&
            ` · ${formatGold(remainingCost)} ${all.source === 'gold' ? 'to buy the rest' : 'in gold for the rest, plus other currencies'}`}
        </span>
      </div>
      <p className="muted small minis-section-description">{copy.description}</p>
      <ul className="minis-grid">
        {visible.map((mini) => (
          <MiniTile key={mini.id} mini={mini} />
        ))}
      </ul>
    </section>
  )
}

function emptyMessage(query: string, status: MiniStatusFilter): string {
  if (query !== '') return `No miniature matching “${query}”.`
  if (status === 'unlocked') return 'No miniatures unlocked yet.'
  if (status === 'locked') return 'Every miniature is unlocked.'
  return 'No miniatures to show.'
}

function MinisView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: overview, isLoading, error, refresh } = useAccountResource(accountId, true, fetchOverview)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<MiniStatusFilter>('all')
  const [sort, setSort] = useState<MiniSort>('price')
  // ~1000 tiles: keep typing responsive while the grid re-renders.
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const minis = useMemo(() => overview?.minis ?? [], [overview])
  const visible = useMemo(
    () => filterMinis(minis, { query: deferredQuery, status, sort }),
    [minis, deferredQuery, status, sort]
  )
  const allGroups = useMemo(() => groupMinisBySource(minis), [minis])
  const visibleGroups = useMemo(() => groupMinisBySource(visible), [visible])
  const unlockedCount = useMemo(() => minis.filter((mini) => mini.isUnlocked).length, [minis])
  const percent = minis.length === 0 ? 0 : Math.round((unlockedCount / minis.length) * 100)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Miniatures</h1>
          <p className="muted" aria-live="polite">
            {overview
              ? `${unlockedCount} of ${minis.length} unlocked (${percent}%) · updated ${relativeTime(new Date(overview.fetchedAt), now)}`
              : 'Every miniature in the game and which ones your account has unlocked.'}
          </p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      {overview && <ProgressBar value={unlockedCount} max={minis.length} label="Miniatures unlocked" />}

      <LoadError subject="your miniatures" error={error} hasData={overview !== null} />

      {overview && !overview.hasGemStoreData && (
        <p className="muted small" role="status">
          The wiki could not be reached, so Gem Store minis are listed under achievements &amp; currencies. Refresh to try
          again.
        </p>
      )}

      {overview && overview.hasGemStoreData && !overview.hasCostData && (
        <p className="muted small" role="status">
          Vendor and Mystic Forge costs could not be loaded from the wiki. Refresh to try again.
        </p>
      )}

      <div className="minis-toolbar">
        <FilterField id="minis-filter" label="Filter miniatures" value={query} onChange={setQuery} />
        <SegmentedControl label="Show" options={STATUS_OPTIONS} value={status} onChange={setStatus} size="small" />
        <SegmentedControl label="Sort by" options={SORT_OPTIONS} value={sort} onChange={setSort} size="small" />
        {overview && (
          <span className="faint small">
            {visible.length} shown
          </span>
        )}
      </div>

      {!overview && isLoading ? (
        <div className="minis-grid" aria-busy="true">
          <Skeleton count={SKELETON_COUNT} height={ICON_SIZE} />
        </div>
      ) : overview && visible.length === 0 ? (
        <p className="muted">{emptyMessage(deferredQuery.trim(), status)}</p>
      ) : (
        visibleGroups.map(
          (group, index) =>
            group.minis.length > 0 && (
              <SourceSection key={group.source} all={allGroups[index] ?? group} visible={group.minis} />
            )
        )
      )}
    </div>
  )
}

export function MinisPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <MinisView accountId={activeAccount.id} />
}
