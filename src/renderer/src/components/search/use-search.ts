import { useEffect, useMemo, useState } from 'react'
import { useInventoryIndex } from '@renderer/components/search/use-inventory-index.ts'
import type { InventoryIndexState } from '@renderer/components/search/use-inventory-index.ts'
import { isWikiSearchable, useWikiSearch } from '@renderer/components/search/use-wiki-search.ts'
import type { WikiSearchState } from '@renderer/components/search/use-wiki-search.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { searchInventory } from '@shared/inventory.ts'
import type { InventoryEntry } from '@shared/inventory.ts'
import { toWikiPagePath, toWikiSearchPath, toWikiUrl } from '@shared/wiki.ts'

export const INVENTORY_RESULT_LIMIT = 40
const SEARCH_DEBOUNCE_MS = 200

/** One row the arrow keys can land on; Enter or a click opens its wiki page. */
export interface SearchOption {
  id: string
  wikiUrl: string
}

export interface SearchState {
  query: string
  setQuery: (query: string) => void
  /** The query results are shown for, trailing `query` by the debounce delay. */
  debounced: string
  inventory: InventoryIndexState
  inventoryResults: InventoryEntry[]
  wiki: WikiSearchState
  options: SearchOption[]
  activeId: string | null
  /** Moves the highlighted row by `delta`, wrapping around. */
  moveActive: (delta: number) => void
  /** Opens the option's wiki page in the wiki panel. */
  activate: (option: SearchOption) => void
}

export function inventoryOptionId(entry: InventoryEntry): string {
  return `search-item-${entry.itemId}`
}

export function wikiOptionId(path: string): string {
  return `search-wiki-${path}`
}

export const WIKI_SEARCH_ALL_ID = 'search-wiki-all'

function buildOptions(inventoryResults: readonly InventoryEntry[], wiki: WikiSearchState, query: string): SearchOption[] {
  const items = inventoryResults.map((entry) => ({
    id: inventoryOptionId(entry),
    wikiUrl: toWikiUrl(toWikiPagePath(entry.name))
  }))
  const pages = wiki.results.map((result) => ({ id: wikiOptionId(result.path), wikiUrl: toWikiUrl(result.path) }))
  const searchAll = isWikiSearchable(query)
    ? [{ id: WIKI_SEARCH_ALL_ID, wikiUrl: toWikiUrl(toWikiSearchPath(query)) }]
    : []
  return [...items, ...pages, ...searchAll]
}

export function useSearch(accountId: string, onActivated: () => void): SearchState {
  const inventory = useInventoryIndex(accountId)
  const { open } = useWiki()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  // Keyed by query so a new search starts on its first row without an effect resetting it.
  const [active, setActive] = useState({ query: '', index: 0 })

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [query])

  const { ensureFresh } = inventory
  // Every new search re-checks the cache age, so results are never more than 15 minutes old.
  useEffect(() => {
    if (debounced.trim() !== '') ensureFresh()
  }, [debounced, ensureFresh])

  const wiki = useWikiSearch(debounced)
  const inventoryResults = useMemo(
    () => (inventory.index ? searchInventory(inventory.index, debounced, INVENTORY_RESULT_LIMIT) : []),
    [inventory.index, debounced]
  )
  const options = useMemo(() => buildOptions(inventoryResults, wiki, debounced), [inventoryResults, wiki, debounced])
  const activeIndex = active.query === debounced ? Math.min(active.index, options.length - 1) : 0

  return {
    query,
    setQuery,
    debounced,
    inventory,
    inventoryResults,
    wiki,
    options,
    activeId: options[activeIndex]?.id ?? null,
    moveActive: (delta) => {
      if (options.length === 0) return
      setActive({ query: debounced, index: (activeIndex + delta + options.length) % options.length })
    },
    activate: (option) => {
      open(option.wikiUrl)
      onActivated()
    }
  }
}
