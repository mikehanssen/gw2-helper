import { useDeferredValue, useMemo, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import { ItemWorthSummary } from '@renderer/components/ui/item-worth-summary.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { formatWorthSuffix, useItemWorth } from '@renderer/lib/use-item-worth.ts'
import type { ItemWorth } from '@renderer/lib/use-item-worth.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { filterMaterialStorage, materialTotals } from '@shared/materials.ts'
import type { MaterialStorage, MaterialStorageCategory } from '@shared/materials.ts'

type StockFilter = 'all' | 'in-stock'

const STOCK_OPTIONS: readonly { value: StockFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in-stock', label: 'In stock' }
]
const SKELETON_CATEGORIES = 3
const SKELETON_HEIGHT = 180

// Material storage is always fetched fresh, so `force` has nothing to bypass.
const fetchStorage: AccountResourceFetcher<MaterialStorage> = ({ accountId }) =>
  window.gwHelper.materials.getStorage(accountId)

function CategorySection({ category, worth }: Readonly<{ category: MaterialStorageCategory; worth: ItemWorth }>) {
  const { filledSlots, totalSlots } = materialTotals([category])
  const headingId = `material-category-${category.id}`
  return (
    <section aria-labelledby={headingId} className="material-category">
      <div className="section-head">
        <h2 id={headingId} className="section-label">
          {category.name}
        </h2>
        <span className="faint small">
          {filledSlots} / {totalSlots} in stock
          {formatWorthSuffix(worth.totalOf(category.slots))}
        </span>
      </div>
      <ul className="material-grid">
        {category.slots.map((slot) => (
          <ItemTile
            key={slot.itemId}
            item={slot}
            count={slot.count}
            isEmpty={slot.count === 0}
            worth={slot.count > 0 ? worth.worthOf(slot.itemId, slot.count) : undefined}
          />
        ))}
      </ul>
    </section>
  )
}

function MaterialStorageView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: storage, isLoading, error, refresh } = useAccountResource(accountId, true, fetchStorage)
  const [query, setQuery] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const visible = useMemo(
    () =>
      storage
        ? filterMaterialStorage(storage.categories, { query: deferredQuery, isInStockOnly: stockFilter === 'in-stock' })
        : [],
    [storage, deferredQuery, stockFilter]
  )
  const totals = useMemo(() => materialTotals(storage?.categories ?? []), [storage])
  // Empty slots are worth nothing, so they are left out of the price lookup.
  const stocked = useMemo(
    () => storage?.categories.flatMap((category) => category.slots.filter((slot) => slot.count > 0)) ?? [],
    [storage]
  )
  const worth = useItemWorth(stocked)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Material storage</h1>
          <p className="muted" aria-live="polite">
            {storage
              ? `${totals.filledSlots} of ${totals.totalSlots} slots in use · ${totals.itemCount.toLocaleString()} items · updated ${relativeTime(new Date(storage.fetchedAt), now)}`
              : 'Loading your material storage…'}
          </p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      <div className="materials-toolbar">
        <FilterField id="material-filter" label="Filter materials" value={query} onChange={setQuery} />
        <SegmentedControl label="Show" options={STOCK_OPTIONS} value={stockFilter} onChange={setStockFilter} size="small" />
      </div>

      {storage && <ItemWorthSummary worth={worth} label="Material storage worth" />}

      <LoadError subject="material storage" error={error} hasData={storage !== null} />

      {!storage && isLoading && <Skeleton count={SKELETON_CATEGORIES} height={SKELETON_HEIGHT} />}

      {storage && visible.length === 0 && (
        <p className="muted">
          {deferredQuery.trim() !== ''
            ? `No material matching “${deferredQuery.trim()}”.`
            : 'Your material storage is empty.'}
        </p>
      )}

      {visible.map((category) => (
        <CategorySection key={category.id} category={category} worth={worth} />
      ))}
    </div>
  )
}

export function MaterialsPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <MaterialStorageView accountId={activeAccount.id} />
}
