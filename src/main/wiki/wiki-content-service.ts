import { z } from 'zod'
import { WIKI_ORIGIN, toWikiPagePath } from '@shared/wiki.ts'
import type { WikiArticle, WikiSearchResult } from '@shared/wiki.ts'

const REQUEST_TIMEOUT_MS = 10_000
/** Articles rarely change; an hour keeps re-opened chips instant without serving stale guides for long. */
const DEFAULT_TTL_MS = 60 * 60 * 1000
/** Searches repeat while typing and backspacing; ten minutes keeps that instant. */
const SEARCH_TTL_MS = 10 * 60 * 1000
const SEARCH_CACHE_LIMIT = 100
const SEARCH_LIMIT_PER_KIND = 8
const SEARCH_RESULT_LIMIT = 10
const MAIN_NAMESPACE = '0'
/** The wiki answers 403 to generic clients (Node's default UA); MediaWiki asks API clients to identify themselves. */
export const DEFAULT_USER_AGENT = 'GW-Helper (Guild Wars 2 desktop companion app)'

/** MediaWiki answers 200 with either `parse` or `error` (e.g. `missingtitle`). */
const parseResponseSchema = z.union([
  z.object({ parse: z.object({ title: z.string(), text: z.string() }) }),
  z.object({ error: z.object({ code: z.string(), info: z.string().default('') }) })
])

const prefixSearchSchema = z.object({
  query: z.object({ prefixsearch: z.array(z.object({ title: z.string() })) })
})

const fullTextSearchSchema = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string(), snippet: z.string().default('') })) })
})

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&nbsp;': ' '
}

export class WikiContentError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WikiContentError'
  }
}

export interface WikiContentService {
  /** The page's parser output (`mw-parser-output`) for a wiki path such as "Gift_of_Blood". */
  getArticle: (wikiPath: string) => Promise<WikiArticle>
  /** Page titles starting with `query` first, then full-text matches; main namespace only. */
  search: (query: string) => Promise<WikiSearchResult[]>
}

interface WikiContentServiceDeps {
  fetchImpl?: typeof fetch
  userAgent?: string
  ttlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  expiresAt: number
}

/** Always on WIKI_ORIGIN: the path only ever becomes the `page` query value, never part of the host or path. */
export function buildParseUrl(wikiPath: string): string {
  const params = new URLSearchParams({
    action: 'parse',
    page: wikiPath,
    prop: 'text',
    format: 'json',
    formatversion: '2',
    redirects: '1'
  })
  return `${WIKI_ORIGIN}/api.php?${params.toString()}`
}

function buildApiUrl(params: Readonly<Record<string, string>>): string {
  const search = new URLSearchParams({ ...params, format: 'json', formatversion: '2' })
  return `${WIKI_ORIGIN}/api.php?${search.toString()}`
}

/** The query only ever becomes a search parameter value. */
export function buildSearchUrls(query: string): { prefix: string; fullText: string } {
  const limit = String(SEARCH_LIMIT_PER_KIND)
  return {
    prefix: buildApiUrl({
      action: 'query',
      list: 'prefixsearch',
      pssearch: query,
      pslimit: limit,
      psnamespace: MAIN_NAMESPACE
    }),
    fullText: buildApiUrl({
      action: 'query',
      list: 'search',
      srsearch: query,
      srlimit: limit,
      srnamespace: MAIN_NAMESPACE,
      srprop: 'snippet'
    })
  }
}

/** Search snippets are HTML with wikitext leftovers; the renderer only gets plain text. */
export function snippetToText(snippet: string): string {
  return snippet
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#0?39|nbsp);/g, (entity) => HTML_ENTITIES[entity] ?? entity)
    .replace(/\[\[|\]\]|\{\{|\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Title matches first (skipping research subpages such as "Mystic Coin/Feast of food"), then full-text matches. */
export function mergeSearchResults(
  prefixTitles: readonly string[],
  fullText: ReadonlyArray<{ title: string; snippet: string }>
): WikiSearchResult[] {
  const seen = new Set<string>()
  const results: WikiSearchResult[] = []
  const add = (title: string, snippet: string) => {
    if (seen.has(title)) return
    seen.add(title)
    results.push({ title, path: toWikiPagePath(title), snippet })
  }
  prefixTitles.filter((title) => !title.includes('/')).forEach((title) => add(title, ''))
  fullText.forEach((entry) => add(entry.title, snippetToText(entry.snippet)))
  return results.slice(0, SEARCH_RESULT_LIMIT)
}

export function createWikiContentService({
  fetchImpl = fetch,
  userAgent = DEFAULT_USER_AGENT,
  ttlMs = DEFAULT_TTL_MS,
  now = () => new Date()
}: Readonly<WikiContentServiceDeps> = {}): WikiContentService {
  const articles = new Map<string, Cached<WikiArticle>>()
  const inFlight = new Map<string, Promise<WikiArticle>>()
  const searches = new Map<string, Cached<WikiSearchResult[]>>()

  async function fetchJson(url: string): Promise<unknown> {
    let response: Response
    try {
      response = await fetchImpl(url, {
        headers: { 'User-Agent': userAgent },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
    } catch {
      throw new WikiContentError('Could not reach the Guild Wars 2 wiki. Check your connection.')
    }
    if (!response.ok) throw new WikiContentError(`The wiki returned an error (HTTP ${response.status}).`)
    return response.json().catch(() => null)
  }

  async function download(wikiPath: string): Promise<WikiArticle> {
    const parsed = parseResponseSchema.safeParse(await fetchJson(buildParseUrl(wikiPath)))
    if (!parsed.success) throw new WikiContentError('Unexpected response from the wiki.')
    if ('error' in parsed.data) {
      throw new WikiContentError(
        parsed.data.error.code === 'missingtitle' ? 'This page does not exist on the wiki.' : 'The wiki could not show this page.'
      )
    }
    return { title: parsed.data.parse.title, html: parsed.data.parse.text }
  }

  async function downloadSearch(query: string): Promise<WikiSearchResult[]> {
    const urls = buildSearchUrls(query)
    // Either list alone is still useful, so one failing request only drops its half.
    const [prefix, fullText] = await Promise.allSettled([fetchJson(urls.prefix), fetchJson(urls.fullText)])
    if (prefix.status === 'rejected' && fullText.status === 'rejected') throw prefix.reason
    const prefixTitles =
      prefix.status === 'fulfilled'
        ? (prefixSearchSchema.safeParse(prefix.value).data?.query.prefixsearch.map((entry) => entry.title) ?? [])
        : []
    const fullTextEntries =
      fullText.status === 'fulfilled' ? (fullTextSearchSchema.safeParse(fullText.value).data?.query.search ?? []) : []
    return mergeSearchResults(prefixTitles, fullTextEntries)
  }

  function rememberSearch(key: string, value: WikiSearchResult[]): void {
    if (searches.size >= SEARCH_CACHE_LIMIT) {
      const oldest = searches.keys().next().value
      if (oldest !== undefined) searches.delete(oldest)
    }
    searches.set(key, { value, expiresAt: now().getTime() + SEARCH_TTL_MS })
  }

  return {
    search: async (query) => {
      const key = query.trim().toLowerCase()
      const cached = searches.get(key)
      if (cached && cached.expiresAt > now().getTime()) return cached.value
      const results = await downloadSearch(query.trim())
      rememberSearch(key, results)
      return results
    },
    getArticle: async (wikiPath) => {
      const cached = articles.get(wikiPath)
      if (cached && cached.expiresAt > now().getTime()) return cached.value
      const pending = inFlight.get(wikiPath)
      if (pending) return pending
      const request = download(wikiPath)
        .then((value) => {
          articles.set(wikiPath, { value, expiresAt: now().getTime() + ttlMs })
          return value
        })
        .finally(() => inFlight.delete(wikiPath))
      inFlight.set(wikiPath, request)
      return request
    }
  }
}
