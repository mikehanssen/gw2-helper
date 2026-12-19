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
import { bankTotals, filterBankTabs, summarizeBankItems } from '@shared/bank.ts'
import type { BankContents, BankItem, BankItemSummary, BankTab } from '@shared/bank.ts'

type BankView = 'tabs' | 'items'

const VIEW_OPTIONS: readonly { value: BankView; label: string }[] = [
  { value: 'tabs', label: 'By tab' },
  { value: 'items', label: 'All items' }
]
const SKELETON_TABS = 3
const SKELETON_HEIGHT = 220

// The bank is always fetched fresh, so `force` has nothing to bypass.
const fetchBank: AccountResourceFetcher<BankContents> = ({ accountId }) => window.gwHelper.bank.getContents(accountId)

function tabItems(tab: Readonly<BankTab>): BankItem[] {
  return tab.slots.flatMap((slot) => (slot.item ? [slot.item] : []))
}

function TabSection({ tab, worth }: Readonly<{ tab: BankTab; worth: ItemWorth }>) {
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
          {formatWorthSuffix(worth.totalOf(tabItems(tab)))}
        </span>
      </div>
      <ul className="material-grid">
        {tab.slots.map((slot) =>
          slot.item ? (
            <ItemTile
              key={slot.index}
              item={slot.item}
              count={slot.item.count}
              worth={worth.worthOf(slot.item.itemId, slot.item.count)}
            />
          ) : (
            <li key={slot.index} className="bank-slot--empty" aria-hidden="true" />
          )
        )}
      </ul>
    </section>
  )
}

function ItemSummaryGrid({ items, worth }: Readonly<{ items: readonly BankItemSummary[]; worth: ItemWorth }>) {
  return (
    <section aria-label="All bank items" className="material-category">
      <ul className="material-grid">
        {items.map((item) => (
          <ItemTile
            key={item.itemId}
            item={item}
            count={item.count}
            worth={worth.worthOf(item.itemId, item.count)}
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
  const items = useMemo(() => bank?.tabs.flatMap(tabItems) ?? [], [bank])
  const worth = useItemWorth(items)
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
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      <div className="materials-toolbar">
        <FilterField id="bank-filter" label="Filter bank items" value={query} onChange={setQuery} />
        <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={setView} size="small" />
      </div>

      {bank && <ItemWorthSummary worth={worth} label="Bank worth" />}

      <LoadError subject="your bank" error={error} hasData={bank !== null} />

      {!bank && isLoading && <Skeleton count={SKELETON_TABS} height={SKELETON_HEIGHT} />}

      {bank && isEmpty && (
        <p className="muted">
          {deferredQuery.trim() !== '' ? `No bank item matching “${deferredQuery.trim()}”.` : 'Your bank is empty.'}
        </p>
      )}

      {bank && view === 'tabs' && visibleTabs.map((tab) => <TabSection key={tab.number} tab={tab} worth={worth} />)}
      {bank && view === 'items' && visibleItems.length > 0 && <ItemSummaryGrid items={visibleItems} worth={worth} />}
    </div>
  )
}

export function BankPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <BankView accountId={activeAccount.id} />
}
