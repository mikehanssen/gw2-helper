import { useEffect, useMemo, useState } from 'react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { useInventoryIndex } from '@renderer/components/search/use-inventory-index.ts'
import type { InventoryIndexState } from '@renderer/components/search/use-inventory-index.ts'
import { isWikiSearchable, useWikiSearch } from '@renderer/components/search/use-wiki-search.ts'
import type { WikiSearchState } from '@renderer/components/search/use-wiki-search.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { searchAchievements } from '@shared/achievements.ts'
import type { Achievement } from '@shared/achievements.ts'
import { searchInventory } from '@shared/inventory.ts'
import type { InventoryEntry } from '@shared/inventory.ts'
import { toWikiPagePath, toWikiSearchPath, toWikiUrl } from '@shared/wiki.ts'

export const INVENTORY_RESULT_LIMIT = 40
export const ACHIEVEMENT_RESULT_LIMIT = 8
const SEARCH_DEBOUNCE_MS = 200

/** One row the arrow keys can land on; Enter or a click opens its wiki page or its achievement. */
export type SearchOption = { id: string; kind: 'wiki'; wikiUrl: string } | { id: string; kind: 'achievement'; achievementId: number }

export interface SearchState {
  query: string
  setQuery: (query: string) => void
  /** The query results are shown for, trailing `query` by the debounce delay. */
  debounced: string
  inventory: InventoryIndexState
  inventoryResults: InventoryEntry[]
  achievementResults: Achievement[]
  wiki: WikiSearchState
  options: SearchOption[]
  activeId: string | null
  /** Moves the highlighted row by `delta`, wrapping around. */
  moveActive: (delta: number) => void
  /** Opens the option's wiki page in the wiki panel, or its achievement on the Achievements page. */
  activate: (option: SearchOption) => void
}

export function inventoryOptionId(entry: InventoryEntry): string {
  return `search-item-${entry.itemId}`
}

export function achievementOptionId(achievement: Achievement): string {
  return `search-achievement-${achievement.id}`
}

export function wikiOptionId(path: string): string {
  return `search-wiki-${path}`
}

export const WIKI_SEARCH_ALL_ID = 'search-wiki-all'

function buildOptions(
  inventoryResults: readonly InventoryEntry[],
  achievementResults: readonly Achievement[],
  wiki: WikiSearchState,
  query: string
): SearchOption[] {
  const items = inventoryResults.map((entry): SearchOption => ({
    id: inventoryOptionId(entry),
    kind: 'wiki',
    wikiUrl: toWikiUrl(toWikiPagePath(entry.name))
  }))
  const achievements = achievementResults.map((achievement): SearchOption => ({
    id: achievementOptionId(achievement),
    kind: 'achievement',
    achievementId: achievement.id
  }))
  const pages = wiki.results.map((result): SearchOption => ({
    id: wikiOptionId(result.path),
    kind: 'wiki',
    wikiUrl: toWikiUrl(result.path)
  }))
  const searchAll: SearchOption[] = isWikiSearchable(query)
    ? [{ id: WIKI_SEARCH_ALL_ID, kind: 'wiki', wikiUrl: toWikiUrl(toWikiSearchPath(query)) }]
    : []
  return [...items, ...achievements, ...pages, ...searchAll]
}

export function useSearch(accountId: string, onActivated: () => void): SearchState {
  const inventory = useInventoryIndex(accountId)
  const { index: achievementIndex, requestLoad: requestAchievements } = useAchievements()
  const { open } = useWiki()
  const { navigate } = useNavigation()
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
    if (debounced.trim() === '') return
    ensureFresh()
    requestAchievements()
  }, [debounced, ensureFresh, requestAchievements])

  const wiki = useWikiSearch(debounced)
  const inventoryResults = useMemo(
    () => (inventory.index ? searchInventory(inventory.index, debounced, INVENTORY_RESULT_LIMIT) : []),
    [inventory.index, debounced]
  )
  const achievementResults = useMemo(
    () => (achievementIndex ? searchAchievements(achievementIndex, debounced).slice(0, ACHIEVEMENT_RESULT_LIMIT) : []),
    [achievementIndex, debounced]
  )
  const options = useMemo(
    () => buildOptions(inventoryResults, achievementResults, wiki, debounced),
    [inventoryResults, achievementResults, wiki, debounced]
  )
  const activeIndex = active.query === debounced ? Math.min(active.index, options.length - 1) : 0

  return {
    query,
    setQuery,
    debounced,
    inventory,
    inventoryResults,
    achievementResults,
    wiki,
    options,
    activeId: options[activeIndex]?.id ?? null,
    moveActive: (delta) => {
      if (options.length === 0) return
      setActive({ query: debounced, index: (activeIndex + delta + options.length) % options.length })
    },
    activate: (option) => {
      if (option.kind === 'achievement') navigate({ name: 'achievements', achievementId: option.achievementId })
      else open(option.wikiUrl)
      onActivated()
    }
  }
}
