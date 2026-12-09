import { BookOpen, Check, RefreshCw, Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import {
  ACHIEVEMENT_RESULT_LIMIT,
  INVENTORY_RESULT_LIMIT,
  WIKI_SEARCH_ALL_ID,
  achievementOptionId,
  inventoryOptionId,
  wikiOptionId
} from '@renderer/components/search/use-search.ts'
import type { SearchOption, SearchState } from '@renderer/components/search/use-search.ts'
import { isWikiSearchable } from '@renderer/components/search/use-wiki-search.ts'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { isAchievementDone } from '@shared/achievements.ts'
import type { Achievement } from '@shared/achievements.ts'
import type { InventoryEntry, ItemLocation } from '@shared/inventory.ts'
import type { WikiSearchResult } from '@shared/wiki.ts'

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

interface OptionProps {
  id: string
  search: SearchState
  className: string
  children: ReactNode
}

/** A listbox row: the input keeps focus, so the mouse picks with mousedown before the input blurs. */
function Option({ id, search, className, children }: Readonly<OptionProps>) {
  const option = search.options.find((entry) => entry.id === id)
  const isActive = search.activeId === id
  return (
    <li
      id={id}
      role="option"
      aria-selected={isActive}
      className={isActive ? `${className} search-option--active` : className}
      onMouseDown={(event) => {
        event.preventDefault()
        if (option) search.activate(option)
      }}
    >
      {children}
    </li>
  )
}

function InventoryRow({ entry, search }: Readonly<{ entry: InventoryEntry; search: SearchState }>) {
  return (
    <Option id={inventoryOptionId(entry)} search={search} className="search-result search-option">
      {entry.icon ? (
        <img src={entry.icon} alt="" width={32} height={32} loading="lazy" className="search-result-icon" />
      ) : (
        <span className="search-result-icon" aria-hidden="true" />
      )}
      <div className="search-result-body">
        <div className="search-result-head">
          <span className="search-result-name">{entry.name}</span>
          {entry.rarity && <span className="faint small">{entry.rarity}</span>}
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
    </Option>
  )
}

function AchievementResultRow({ achievement, search }: Readonly<{ achievement: Achievement; search: SearchState }>) {
  const { index, progressById } = useAchievements()
  const category = index?.categoriesById.get(index.categoryIdByAchievementId.get(achievement.id) ?? -1)
  const icon = achievement.icon ?? category?.icon ?? null
  const isDone = isAchievementDone(progressById.get(achievement.id))

  return (
    <Option id={achievementOptionId(achievement)} search={search} className="search-result search-option">
      {icon ? (
        <img src={icon} alt="" width={32} height={32} loading="lazy" className="search-result-icon" />
      ) : (
        <span className="search-result-icon" aria-hidden="true" />
      )}
      <div className="search-result-body">
        <div className="search-result-head">
          <span className="search-result-name">{achievement.name}</span>
          {isDone && (
            <span className="chip chip--done">
              <Check size={12} strokeWidth={2.5} aria-hidden="true" /> Done
            </span>
          )}
        </div>
        {category && <span className="faint small">{category.name}</span>}
      </div>
    </Option>
  )
}

function WikiRow({ result, search }: Readonly<{ result: WikiSearchResult; search: SearchState }>) {
  return (
    <Option id={wikiOptionId(result.path)} search={search} className="search-wiki-result search-option">
      <BookOpen size={16} strokeWidth={2} aria-hidden="true" className="search-wiki-icon" />
      <div className="search-result-body">
        <span className="search-result-name">{result.title}</span>
        {result.snippet && <span className="search-wiki-snippet">{result.snippet}</span>}
      </div>
    </Option>
  )
}

function InventorySection({ search }: Readonly<{ search: SearchState }>) {
  const { inventory, inventoryResults, debounced } = search
  const { index, status, error, refresh } = inventory
  const now = useNow()
  const isFirstLoad = status === 'loading' && !index
  const count = inventoryResults.length

  return (
    <section className="search-section" aria-label="Your items">
      <div className="search-section-head">
        <h3 className="search-section-title">Your items</h3>
        <span className="faint small" aria-live="polite">
          {isFirstLoad
            ? 'Loading your characters, bank and material storage…'
            : index
              ? `${count === INVENTORY_RESULT_LIMIT ? `Top ${INVENTORY_RESULT_LIMIT}` : count} ${count === 1 ? 'match' : 'matches'} · updated ${relativeTime(new Date(index.fetchedAt), now)}`
              : 'Not loaded yet'}
        </span>
        <button
          type="button"
          className="link-button search-section-action"
          onMouseDown={(event) => event.preventDefault()}
          onClick={refresh}
          disabled={status === 'loading'}
        >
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
      {index && count === 0 && debounced.trim() !== '' && (
        <p className="search-popover-empty muted">No item matching “{debounced.trim()}” in your storage.</p>
      )}
      {count > 0 && (
        <ul className="search-results" role="listbox" aria-label="Your items">
          {inventoryResults.map((entry) => (
            <InventoryRow key={entry.itemId} entry={entry} search={search} />
          ))}
        </ul>
      )}
    </section>
  )
}

function AchievementSection({ search }: Readonly<{ search: SearchState }>) {
  const { achievementResults, debounced } = search
  const { index, catalog } = useAchievements()
  const query = debounced.trim()
  if (query === '') return null
  const count = achievementResults.length

  return (
    <section className="search-section" aria-label="Achievements">
      <div className="search-section-head">
        <h3 className="search-section-title">Achievements</h3>
        <span className="faint small" aria-live="polite">
          {index
            ? `${count === ACHIEVEMENT_RESULT_LIMIT ? `Top ${ACHIEVEMENT_RESULT_LIMIT}` : count} ${count === 1 ? 'match' : 'matches'}`
            : catalog.isLoading
              ? 'Loading achievements…'
              : 'Not loaded yet'}
        </span>
      </div>
      {catalog.error && !index && (
        <p className="search-popover-error" role="alert">
          Could not load achievements: {catalog.error}
        </p>
      )}
      {index && count === 0 && <p className="search-popover-empty muted">No achievement matching “{query}”.</p>}
      {count > 0 && (
        <ul className="search-results" role="listbox" aria-label="Achievements">
          {achievementResults.map((achievement) => (
            <AchievementResultRow key={achievement.id} achievement={achievement} search={search} />
          ))}
        </ul>
      )}
    </section>
  )
}

function WikiSection({ search }: Readonly<{ search: SearchState }>) {
  const { wiki, debounced } = search
  if (!isWikiSearchable(debounced)) return null
  const query = debounced.trim()

  return (
    <section className="search-section" aria-label="Guild Wars 2 Wiki">
      <div className="search-section-head">
        <h3 className="search-section-title">Wiki</h3>
        <span className="faint small" aria-live="polite">
          {wiki.isLoading ? 'Searching the wiki…' : `${wiki.results.length} ${wiki.results.length === 1 ? 'page' : 'pages'}`}
        </span>
      </div>
      {wiki.error && (
        <p className="search-popover-error" role="alert">
          Could not search the wiki: {wiki.error}
        </p>
      )}
      <ul className="search-results" role="listbox" aria-label="Wiki pages">
        {wiki.results.map((result) => (
          <WikiRow key={result.path} result={result} search={search} />
        ))}
        <Option id={WIKI_SEARCH_ALL_ID} search={search} className="search-wiki-result search-wiki-all search-option">
          <Search size={16} strokeWidth={2} aria-hidden="true" className="search-wiki-icon" />
          <span className="search-result-name">Search the wiki for “{query}”</span>
        </Option>
      </ul>
    </section>
  )
}

/** Matches in the account's storage, then achievements, then wiki pages; rows are options of the search combobox. */
export function SearchResults({ search, id }: Readonly<{ search: SearchState; id: string }>) {
  return (
    <div id={id} className="search-sections">
      <InventorySection search={search} />
      <AchievementSection search={search} />
      <WikiSection search={search} />
    </div>
  )
}

/** Arrow keys move through the rows, Enter opens the highlighted one; returns true when it handled the key. */
export function handleResultsKey(key: string, search: SearchState): boolean {
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    search.moveActive(key === 'ArrowDown' ? 1 : -1)
    return true
  }
  if (key === 'Enter') {
    const option: SearchOption | undefined = search.options.find((entry) => entry.id === search.activeId)
    if (option) search.activate(option)
    return option !== undefined
  }
  return false
}
