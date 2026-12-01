import { useDeferredValue, useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { useAccountResource } from '@renderer/components/dashboard/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/components/dashboard/use-account-resource.ts'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { bankTotals, filterBankTabs, summarizeBankItems } from '@shared/bank.ts'
import type { BankContents, BankItem, BankItemSummary, BankTab } from '@shared/bank.ts'
import { toWikiUrl } from '@shared/wiki.ts'

type BankView = 'tabs' | 'items'

const VIEW_OPTIONS: readonly { value: BankView; label: string }[] = [
  { value: 'tabs', label: 'By tab' },
  { value: 'items', label: 'All items' }
]
const SKELETON_TABS = 3
const SKELETON_HEIGHT = 220

// The bank is always fetched fresh, so `force` has nothing to bypass.
const fetchBank: AccountResourceFetcher<BankContents> = ({ accountId }) => window.gwHelper.bank.getContents(accountId)

function ItemTile({ item, detail }: Readonly<{ item: BankItem; detail?: string }>) {
  const { open } = useWiki()
  const count = item.count.toLocaleString()
  return (
    <li>
      <button
        type="button"
        className="material-tile"
        title={detail ? `${item.name}: ${count} (${detail})` : `${item.name}: ${count}`}
        aria-label={`${item.name}, ${count} stored${detail ? ` in ${detail}` : ''}. Open on the wiki`}
        onClick={() => open(toWikiUrl(item.name.replace(/ /g, '_')))}
      >
        {item.icon ? (
          <img src={item.icon} alt="" width={40} height={40} loading="lazy" className="material-tile-icon" />
        ) : (
          <span className="material-tile-icon" aria-hidden="true" />
        )}
        <span className="material-tile-count">{count}</span>
        <span className="material-tile-name">{item.name}</span>
        {detail && <span className="bank-tile-detail">{detail}</span>}
      </button>
    </li>
  )
}

function TabSection({ tab }: Readonly<{ tab: BankTab }>) {
  const { usedSlots, totalSlots } = bankTotals([tab])
  const headingId = `bank-tab-${tab.number}`
  return (
    <section aria-labelledby={headingId} className="material-category">
      <div className="section-head">
        <h2 id={headingId} className="section-label">
          Tab {tab.number}
        </h2>
        <span className="faint small">
          {usedSlots} / {totalSlots} slots used
        </span>
      </div>
      <ul className="material-grid">
        {tab.slots.map((slot) =>
          slot.item ? (
            <ItemTile key={slot.index} item={slot.item} />
          ) : (
            <li key={slot.index} className="bank-slot--empty" aria-hidden="true" />
          )
        )}
      </ul>
    </section>
  )
}

function ItemSummaryGrid({ items }: Readonly<{ items: readonly BankItemSummary[] }>) {
  return (
    <section aria-label="All bank items" className="material-category">
      <ul className="material-grid">
        {items.map((item) => (
          <ItemTile
            key={item.itemId}
            item={item}
            detail={`${item.tabNumbers.length === 1 ? 'Tab' : 'Tabs'} ${item.tabNumbers.join(', ')}`}
          />
        ))}
      </ul>
    </section>
  )
}

function BankView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: bank, isLoading, error, refresh } = useAccountResource(accountId, true, fetchBank)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<BankView>('tabs')
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const visibleTabs = useMemo(() => (bank ? filterBankTabs(bank.tabs, deferredQuery) : []), [bank, deferredQuery])
  const visibleItems = useMemo(() => (bank ? summarizeBankItems(bank.tabs, deferredQuery) : []), [bank, deferredQuery])
  const totals = useMemo(() => bankTotals(bank?.tabs ?? []), [bank])
  const isEmpty = view === 'tabs' ? visibleTabs.length === 0 : visibleItems.length === 0

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Bank</h1>
          <p className="muted" aria-live="polite">
            {bank
              ? `${bank.tabs.length} tabs · ${totals.usedSlots} of ${totals.totalSlots} slots used · ${totals.distinctItems.toLocaleString()} distinct items · updated ${relativeTime(new Date(bank.fetchedAt), now)}`
              : 'Loading your bank…'}
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={isLoading}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      <div className="materials-toolbar">
        <div className="search-field">
          <Search size={16} strokeWidth={2} aria-hidden="true" />
          <label htmlFor="bank-filter" className="visually-hidden">
            Filter bank items
          </label>
          <input
            id="bank-filter"
            type="search"
            autoComplete="off"
            placeholder="Filter bank items…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={setView} size="small" />
      </div>

      {error && (
        <p className="error-text" role="alert">
          Could not load your bank: {error}
          {bank ? ' Showing the last loaded results.' : ''}
        </p>
      )}

      {!bank && isLoading && <Skeleton count={SKELETON_TABS} height={SKELETON_HEIGHT} />}

      {bank && isEmpty && (
        <p className="muted">
          {deferredQuery.trim() !== '' ? `No bank item matching “${deferredQuery.trim()}”.` : 'Your bank is empty.'}
        </p>
      )}

      {bank && view === 'tabs' && visibleTabs.map((tab) => <TabSection key={tab.number} tab={tab} />)}
      {bank && view === 'items' && visibleItems.length > 0 && <ItemSummaryGrid items={visibleItems} />}
    </div>
  )
}

export function BankPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <BankView accountId={activeAccount.id} />
}
