import { z } from 'zod'
import { WIKI_ORIGIN } from '@shared/wiki.ts'
import { DEFAULT_REQUEST_TIMEOUT_MS, DEFAULT_USER_AGENT } from '@main/http/defaults.ts'

const DEFAULT_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_MS
/** Semantic MediaWiki's maximum page size. */
const PAGE_SIZE = 500
/** Guards against a wiki that keeps answering with a continue offset. */
const MAX_PAGES = 10

export class WikiAskError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WikiAskError'
  }
}

export interface AskResult<T> {
  title: string
  printouts: T
}

/** `results` is an object keyed by page title, or an empty array when nothing matches. */
function askResponseSchema<T extends z.ZodType>(printoutsSchema: T) {
  return z.object({
    'query-continue-offset': z.number().int().optional(),
    query: z.object({
      results: z.union([
        z.record(z.string(), z.object({ printouts: printoutsSchema })),
        z.array(z.unknown()).transform(() => ({}))
      ])
    })
  })
}

/** `query` is conditions plus printouts, e.g. `[[Category:X]]|?Has game id`; it only ever becomes a parameter value. */
export function buildAskUrl(query: string, offset: number): string {
  const params = new URLSearchParams({
    action: 'ask',
    format: 'json',
    query: `${query}|limit=${PAGE_SIZE}|offset=${offset}`
  })
  return `${WIKI_ORIGIN}/api.php?${params.toString()}`
}

async function fetchJson(fetchImpl: typeof fetch, url: string, timeoutMs: number): Promise<unknown> {
  let response: Response
  try {
    response = await fetchImpl(url, {
      headers: { 'User-Agent': DEFAULT_USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch {
    throw new WikiAskError('Could not reach the Guild Wars 2 wiki.')
  }
  if (!response.ok) throw new WikiAskError(`The wiki returned an error (HTTP ${response.status}).`)
  return response.json().catch(() => null)
}

/**
 * Runs a Semantic MediaWiki `ask` query, following continue offsets, and validates every result's printouts.
 * `timeoutMs` covers each page's whole response, body included.
 */
export async function askAll<T extends z.ZodType>(
  fetchImpl: typeof fetch,
  query: string,
  printoutsSchema: T,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<AskResult<z.infer<T>>[]> {
  const schema = askResponseSchema(printoutsSchema)
  const results: AskResult<z.infer<T>>[] = []
  let offset: number | undefined = 0
  for (let page = 0; page < MAX_PAGES && offset !== undefined; page++) {
    const parsed = schema.safeParse(await fetchJson(fetchImpl, buildAskUrl(query, offset), timeoutMs))
    if (!parsed.success) throw new WikiAskError('Unexpected response from the wiki.')
    const entries = Object.entries(parsed.data.query.results) as [string, { printouts: z.infer<T> }][]
    results.push(...entries.map(([title, result]) => ({ title, printouts: result.printouts })))
    offset = parsed.data['query-continue-offset']
  }
  return results
}
