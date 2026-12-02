import { useDeferredValue, useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { useMaterialStorage } from '@renderer/components/materials/use-material-storage.ts'
import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { filterMaterialStorage, materialTotals } from '@shared/materials.ts'
import type { MaterialStorageCategory } from '@shared/materials.ts'

type StockFilter = 'all' | 'in-stock'

const STOCK_OPTIONS: readonly { value: StockFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in-stock', label: 'In stock' }
]
const SKELETON_CATEGORIES = 3
const SKELETON_HEIGHT = 180

function CategorySection({ category }: Readonly<{ category: MaterialStorageCategory }>) {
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
        </span>
      </div>
      <ul className="material-grid">
        {category.slots.map((slot) => (
          <ItemTile key={slot.itemId} item={slot} count={slot.count} isEmpty={slot.count === 0} />
        ))}
      </ul>
    </section>
  )
}

function MaterialStorageView({ accountId }: Readonly<{ accountId: string }>) {
  const { storage, status, error, refresh } = useMaterialStorage(accountId)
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
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={status === 'loading'}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={status === 'loading' ? 'spin' : undefined} />
          {status === 'loading' ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      <div className="materials-toolbar">
        <div className="search-field">
          <Search size={16} strokeWidth={2} aria-hidden="true" />
          <label htmlFor="material-filter" className="visually-hidden">
            Filter materials
          </label>
          <input
            id="material-filter"
            type="search"
            autoComplete="off"
            placeholder="Filter materials…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <SegmentedControl label="Show" options={STOCK_OPTIONS} value={stockFilter} onChange={setStockFilter} size="small" />
      </div>

      {error && (
        <p className="error-text" role="alert">
          Could not load material storage: {error}
          {storage ? ' Showing the last loaded results.' : ''}
        </p>
      )}

      {!storage && status === 'loading' && <Skeleton count={SKELETON_CATEGORIES} height={SKELETON_HEIGHT} />}

      {storage && visible.length === 0 && (
        <p className="muted">
          {deferredQuery.trim() !== ''
            ? `No material matching “${deferredQuery.trim()}”.`
            : 'Your material storage is empty.'}
        </p>
      )}

      {visible.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  )
}

export function MaterialsPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <MaterialStorageView accountId={activeAccount.id} />
}
