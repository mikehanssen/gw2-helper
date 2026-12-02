import { useDeferredValue, useMemo, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { armoryTotals, filterLegendaryArmory } from '@shared/legendary-armory.ts'
import type { ArmoryCategory, ArmoryItem, ArmoryStatusFilter, LegendaryArmory } from '@shared/legendary-armory.ts'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

const STATUS_OPTIONS: readonly { value: ArmoryStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unlocked', label: 'Unlocked' },
  { value: 'missing', label: 'Missing' }
]
const SKELETON_CATEGORIES = 3
const SKELETON_HEIGHT = 180

// The armory is always fetched fresh, so `force` has nothing to bypass.
const fetchArmory: AccountResourceFetcher<LegendaryArmory> = ({ accountId }) =>
  window.gwHelper.legendaryArmory.get(accountId)

function tileClassName(item: Readonly<ArmoryItem>): string {
  if (item.count === 0) return 'armory-tile armory-tile--locked'
  if (item.count >= item.maxCount) return 'armory-tile armory-tile--complete'
  return 'armory-tile'
}

function ArmoryTile({ item }: Readonly<{ item: ArmoryItem }>) {
  const { open } = useWiki()
  const countLabel = `${item.count} / ${item.maxCount}`
  return (
    <li>
      <button
        type="button"
        className={tileClassName(item)}
        title={`${item.name}: ${countLabel}`}
        aria-label={`${item.name}, ${item.count} of ${item.maxCount} unlocked. Open on the wiki`}
        onClick={() => open(toWikiUrl(toWikiPagePath(item.name)))}
      >
        {item.icon ? (
          <img src={item.icon} alt="" width={40} height={40} loading="lazy" className="armory-tile-icon" />
        ) : (
          <span className="armory-tile-icon" aria-hidden="true" />
        )}
        <span className="armory-tile-count">{countLabel}</span>
        <span className="armory-tile-name">{item.name}</span>
      </button>
    </li>
  )
}

function CategorySection({ category }: Readonly<{ category: ArmoryCategory }>) {
  const { unlockedItems, totalItems } = armoryTotals([category])
  const headingId = `armory-category-${category.id}`
  return (
    <section aria-labelledby={headingId} className="armory-category">
      <div className="section-head">
        <h2 id={headingId} className="section-label">
          {category.name}
        </h2>
        <span className="faint small">
          {unlockedItems} / {totalItems} unlocked
        </span>
      </div>
      <ul className="armory-grid">
        {category.items.map((item) => (
          <ArmoryTile key={item.itemId} item={item} />
        ))}
      </ul>
    </section>
  )
}

function LegendaryArmoryView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: armory, isLoading, error, refresh } = useAccountResource(accountId, true, fetchArmory)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ArmoryStatusFilter>('all')
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const visible = useMemo(
    () => (armory ? filterLegendaryArmory(armory.categories, { query: deferredQuery, status: statusFilter }) : []),
    [armory, deferredQuery, statusFilter]
  )
  const totals = useMemo(() => armoryTotals(armory?.categories ?? []), [armory])

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Legendary Armory</h1>
          <p className="muted" aria-live="polite">
            {armory
              ? `${totals.unlockedItems} of ${totals.totalItems} items unlocked · ${totals.completeItems} at max count · updated ${relativeTime(new Date(armory.fetchedAt), now)}`
              : 'Loading your Legendary Armory…'}
          </p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      <div className="armory-toolbar">
        <FilterField id="armory-filter" label="Filter legendary items" value={query} onChange={setQuery} />
        <SegmentedControl label="Show" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} size="small" />
      </div>

      <LoadError subject="the Legendary Armory" error={error} hasData={armory !== null} />

      {!armory && isLoading && <Skeleton count={SKELETON_CATEGORIES} height={SKELETON_HEIGHT} />}

      {armory && visible.length === 0 && (
        <p className="muted">
          {deferredQuery.trim() !== ''
            ? `No legendary item matching “${deferredQuery.trim()}”.`
            : statusFilter === 'unlocked'
              ? 'No legendary items unlocked yet.'
              : 'Nothing to show.'}
        </p>
      )}

      {visible.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  )
}

export function LegendaryArmoryPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <LegendaryArmoryView accountId={activeAccount.id} />
}
