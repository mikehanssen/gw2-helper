import { useDeferredValue, useMemo, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { ItemTile } from '@renderer/components/ui/item-tile.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { formatGold } from '@renderer/lib/format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import type { ItemLocation } from '@shared/inventory.ts'
import type { CleanupAction, CleanupGroup, CleanupGroupResult, CleanupPlan, CleanupSuggestion } from '@shared/inventory-cleanup.ts'
import { matchesQueryWords, toQueryWords } from '@shared/search-text.ts'

const GROUP_LABELS: Readonly<Record<CleanupGroup, string>> = {
  sell: 'Sell',
  salvage: 'Salvage',
  consume: 'Use up'
}
const ACTION_LABELS: Readonly<Record<CleanupAction, string>> = {
  'trading-post': 'Trading Post',
  vendor: 'Vendor',
  salvage: 'Salvage',
  open: 'Open',
  consume: 'Consume'
}
const EMPTY_GROUP_MESSAGES: Readonly<Record<CleanupGroup, string>> = {
  sell: 'Nothing worth selling right now.',
  salvage: 'No unused gear to salvage.',
  consume: 'No containers or boosters waiting to be used.'
}
const SKELETON_SECTIONS = 2
const SKELETON_HEIGHT = 220

const fetchPlan: AccountResourceFetcher<CleanupPlan> = (input) => window.gwHelper.inventory.getCleanupPlan(input)

function locationLabel(location: Readonly<ItemLocation>): string {
  const place = location.kind === 'bank' ? 'Bank' : location.kind === 'shared' ? 'Shared slots' : (location.character ?? 'Bags')
  return `${place} ×${location.count.toLocaleString()}`
}

function suggestionDetail(suggestion: Readonly<CleanupSuggestion>): string {
  const value = suggestion.estimatedValue === null ? '' : ` · ${formatGold(suggestion.estimatedValue)}`
  const caveat = suggestion.note ? ' · check binding' : ''
  return `${ACTION_LABELS[suggestion.action]}${value}${caveat}`
}

function suggestionTitle(suggestion: Readonly<CleanupSuggestion>): string {
  const lines = [
    `${suggestion.name}: ${suggestion.count.toLocaleString()}`,
    suggestion.reason,
    suggestion.locations.map(locationLabel).join(', '),
    suggestion.note
  ]
  return lines.filter((line): line is string => Boolean(line)).join('\n')
}

function groupOptionLabel(group: Readonly<CleanupGroupResult>): string {
  return `${GROUP_LABELS[group.group]} (${group.suggestions.length})`
}

function SuggestionGrid({ suggestions }: Readonly<{ suggestions: readonly CleanupSuggestion[] }>) {
  return (
    <section aria-label="Suggestions" className="material-category">
      <ul className="material-grid">
        {suggestions.map((suggestion) => (
          <ItemTile
            key={suggestion.itemId}
            item={suggestion}
            count={suggestion.count}
            detail={suggestionDetail(suggestion)}
            title={suggestionTitle(suggestion)}
          />
        ))}
      </ul>
    </section>
  )
}

function InventoryCleanupView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: plan, isLoading, error, refresh } = useAccountResource(accountId, true, fetchPlan)
  const [query, setQuery] = useState('')
  const [activeGroup, setActiveGroup] = useState<CleanupGroup>('sell')
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  const group = plan?.groups.find((candidate) => candidate.group === activeGroup) ?? null
  const visible = useMemo(() => {
    const words = toQueryWords(deferredQuery)
    return (group?.suggestions ?? []).filter((suggestion) => matchesQueryWords(suggestion.name, words))
  }, [group, deferredQuery])
  const groupOptions = useMemo(
    () => (plan?.groups ?? []).map((candidate) => ({ value: candidate.group, label: groupOptionLabel(candidate) })),
    [plan]
  )
  const sellTotal = plan?.groups.find((candidate) => candidate.group === 'sell')?.totalValue ?? 0

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Inventory cleanup</h1>
          <p className="muted" aria-live="polite">
            {plan
              ? `Bags, bank and shared slots · about ${formatGold(sellTotal)} from selling · updated ${relativeTime(new Date(plan.fetchedAt), now)}`
              : 'Checking your inventory…'}
          </p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={refresh} />
      </header>

      <div className="materials-toolbar">
        <FilterField id="cleanup-filter" label="Filter suggestions" value={query} onChange={setQuery} />
        {groupOptions.length > 0 && (
          <SegmentedControl label="Action" options={groupOptions} value={activeGroup} onChange={setActiveGroup} size="small" />
        )}
      </div>

      <p className="faint small">
        Suggestions only: legendary and ascended items, equipped gear, material storage, food and utilities are never
        listed. Values are instant-sell prices after Trading Post fees.
      </p>

      <LoadError subject="your inventory" error={error} hasData={plan !== null} />

      {!plan && isLoading && <Skeleton count={SKELETON_SECTIONS} height={SKELETON_HEIGHT} />}

      {plan && visible.length === 0 && (
        <p className="muted">
          {deferredQuery.trim() !== '' ? `No suggestion matching “${deferredQuery.trim()}”.` : EMPTY_GROUP_MESSAGES[activeGroup]}
        </p>
      )}

      {visible.length > 0 && <SuggestionGrid suggestions={visible} />}
    </div>
  )
}

export function InventoryCleanupPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <InventoryCleanupView accountId={activeAccount.id} />
}
