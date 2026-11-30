import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, RefreshCw, Search } from 'lucide-react'
import { useInventoryIndex } from '@renderer/components/search/use-inventory-index.ts'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { searchInventory } from '@shared/inventory.ts'
import type { InventoryEntry, ItemLocation } from '@shared/inventory.ts'
import { toWikiUrl } from '@shared/wiki.ts'

const RESULT_LIMIT = 40
const SEARCH_DEBOUNCE_MS = 200

const LOCATION_LABELS: Readonly<Record<Exclude<ItemLocation['kind'], 'character' | 'equipped'>, string>> = {
  materials: 'Material storage',
  bank: 'Bank',
  shared: 'Shared slots'
}

function locationLabel(location: ItemLocation): string {
  if (location.kind === 'character') return location.character ?? 'Character'
  if (location.kind === 'equipped') return `${location.character ?? 'Character'} (equipped)`
  return LOCATION_LABELS[location.kind]
}

function ResultRow({ entry }: Readonly<{ entry: InventoryEntry }>) {
  const { open } = useWiki()
  return (
    <li className="search-result">
      {entry.icon ? (
        <img src={entry.icon} alt="" width={32} height={32} loading="lazy" className="search-result-icon" />
      ) : (
        <span className="search-result-icon" aria-hidden="true" />
      )}
      <div className="search-result-body">
        <div className="search-result-head">
          <span className="search-result-name">{entry.name}</span>
          {entry.rarity && <span className="faint small">{entry.rarity}</span>}
          <button
            type="button"
            className="icon-button search-result-wiki"
            aria-label={`Open ${entry.name} on the wiki`}
            onClick={() => open(toWikiUrl(entry.name.replace(/ /g, '_')))}
          >
            <BookOpen size={14} strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="search-result-total">{entry.total.toLocaleString()}</span>
        </div>
        <ul className="search-result-locations" aria-label={`Where ${entry.name} is stored`}>
          {entry.locations.map((location) => (
            <li key={`${location.kind}:${location.character ?? ''}`} className="chip chip--muted">
              {locationLabel(location)} <strong>{location.count.toLocaleString()}</strong>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}

export function ItemSearch({ accountId }: Readonly<{ accountId: string }>) {
  const { index, status, error, ensureFresh, refresh } = useInventoryIndex(accountId)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const now = useNow()

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [query])

  // Every new search re-checks the cache age, so results are never more than 15 minutes old.
  useEffect(() => {
    if (debounced.trim() !== '') ensureFresh()
  }, [debounced, ensureFresh])

  useEffect(() => {
    function focusOnShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    window.addEventListener('keydown', focusOnShortcut)
    window.addEventListener('mousedown', closeOnOutsideClick)
    return () => {
      window.removeEventListener('keydown', focusOnShortcut)
      window.removeEventListener('mousedown', closeOnOutsideClick)
    }
  }, [])

  const results = useMemo(() => (index ? searchInventory(index, debounced, RESULT_LIMIT) : []), [index, debounced])
  const isPopoverOpen = isOpen && query.trim() !== ''
  const isFirstLoad = status === 'loading' && !index

  return (
    <div className="item-search" ref={rootRef}>
      <div className="search-field">
        <Search size={16} strokeWidth={2} aria-hidden="true" />
        <label htmlFor="item-search" className="visually-hidden">
          Search your items
        </label>
        <input
          ref={inputRef}
          id="item-search"
          type="search"
          role="combobox"
          aria-expanded={isPopoverOpen}
          aria-controls="item-search-results"
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Search your items: bank, materials, characters…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
          }}
          onFocus={() => {
            setIsOpen(true)
            ensureFresh()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false)
              inputRef.current?.blur()
            }
          }}
        />
        <kbd>⌘K</kbd>
      </div>

      {isPopoverOpen && (
        <div id="item-search-results" className="search-popover" role="region" aria-label="Item search results">
          <div className="search-popover-head">
            <span className="muted small" aria-live="polite">
              {isFirstLoad
                ? 'Loading your characters, bank and material storage…'
                : index
                  ? `${results.length === RESULT_LIMIT ? `Top ${RESULT_LIMIT}` : results.length} ${results.length === 1 ? 'match' : 'matches'} · ${index.entries.length.toLocaleString()} items indexed · updated ${relativeTime(new Date(index.fetchedAt), now)}`
                  : 'Not loaded yet'}
            </span>
            <button type="button" className="btn btn--small" onClick={refresh} disabled={status === 'loading'}>
              <RefreshCw size={14} strokeWidth={2} aria-hidden="true" className={status === 'loading' ? 'spin' : undefined} />
              {status === 'loading' ? 'Refreshing' : 'Refresh'}
            </button>
          </div>
          {error && (
            <p className="search-popover-error" role="alert">
              Could not refresh: {error}
              {index ? ' Showing the last saved results.' : ''}
            </p>
          )}
          {index && results.length === 0 && debounced.trim() !== '' && (
            <p className="search-popover-empty muted">No item matching “{debounced.trim()}” in your storage.</p>
          )}
          {results.length > 0 && (
            <ul className="search-results">
              {results.map((entry) => (
                <ResultRow key={entry.itemId} entry={entry} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
