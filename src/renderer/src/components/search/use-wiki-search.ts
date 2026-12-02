import { useEffect, useState } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { WIKI_SEARCH_MIN_LENGTH } from '@shared/wiki.ts'
import type { WikiSearchResult } from '@shared/wiki.ts'

export interface WikiSearchState {
  /** The query these results belong to; results for an older query are never shown for a newer one. */
  query: string
  results: WikiSearchResult[]
  isLoading: boolean
  error: string | null
}

const IDLE: WikiSearchState = { query: '', results: [], isLoading: false, error: null }

export function isWikiSearchable(query: string): boolean {
  return query.trim().length >= WIKI_SEARCH_MIN_LENGTH
}

/** Wiki page matches for an already debounced query. */
export function useWikiSearch(query: string): WikiSearchState {
  const [state, setState] = useState<WikiSearchState>(IDLE)
  const trimmed = query.trim()

  useEffect(() => {
    if (!isWikiSearchable(trimmed)) return
    let isCurrent = true
    setState((previous) => ({ ...previous, query: trimmed, isLoading: true, error: null }))
    window.gwHelper.wiki
      .search(trimmed)
      .then((result) => {
        if (isCurrent) setState({ query: trimmed, results: unwrap(result), isLoading: false, error: null })
      })
      .catch((caught: unknown) => {
        if (isCurrent) setState({ query: trimmed, results: [], isLoading: false, error: toErrorMessage(caught) })
      })
    return () => {
      isCurrent = false
    }
  }, [trimmed])

  if (!isWikiSearchable(trimmed)) return IDLE
  // Until the effect catches up, a new query shows as loading rather than with the previous query's pages.
  return state.query === trimmed ? state : { query: trimmed, results: [], isLoading: true, error: null }
}
