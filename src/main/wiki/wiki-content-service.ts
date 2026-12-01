import { z } from 'zod'
import { WIKI_ORIGIN } from '@shared/wiki.ts'
import type { WikiArticle } from '@shared/wiki.ts'

const REQUEST_TIMEOUT_MS = 10_000
/** Articles rarely change; an hour keeps re-opened chips instant without serving stale guides for long. */
const DEFAULT_TTL_MS = 60 * 60 * 1000
/** The wiki answers 403 to generic clients (Node's default UA); MediaWiki asks API clients to identify themselves. */
const DEFAULT_USER_AGENT = 'GW-Helper (Guild Wars 2 desktop companion app)'

/** MediaWiki answers 200 with either `parse` or `error` (e.g. `missingtitle`). */
const parseResponseSchema = z.union([
  z.object({ parse: z.object({ title: z.string(), text: z.string() }) }),
  z.object({ error: z.object({ code: z.string(), info: z.string().default('') }) })
])

export class WikiContentError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WikiContentError'
  }
}

export interface WikiContentService {
  /** The page's parser output (`mw-parser-output`) for a wiki path such as "Gift_of_Blood". */
  getArticle: (wikiPath: string) => Promise<WikiArticle>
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

export function createWikiContentService({
  fetchImpl = fetch,
  userAgent = DEFAULT_USER_AGENT,
  ttlMs = DEFAULT_TTL_MS,
  now = () => new Date()
}: Readonly<WikiContentServiceDeps> = {}): WikiContentService {
  const articles = new Map<string, Cached<WikiArticle>>()
  const inFlight = new Map<string, Promise<WikiArticle>>()

  async function download(wikiPath: string): Promise<WikiArticle> {
    let response: Response
    try {
      response = await fetchImpl(buildParseUrl(wikiPath), {
        headers: { 'User-Agent': userAgent },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
    } catch {
      throw new WikiContentError('Could not reach the Guild Wars 2 wiki. Check your connection.')
    }
    if (!response.ok) throw new WikiContentError(`The wiki returned an error (HTTP ${response.status}).`)

    const parsed = parseResponseSchema.safeParse(await response.json().catch(() => null))
    if (!parsed.success) throw new WikiContentError('Unexpected response from the wiki.')
    if ('error' in parsed.data) {
      throw new WikiContentError(
        parsed.data.error.code === 'missingtitle' ? 'This page does not exist on the wiki.' : 'The wiki could not show this page.'
      )
    }
    return { title: parsed.data.parse.title, html: parsed.data.parse.text }
  }

  return {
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
