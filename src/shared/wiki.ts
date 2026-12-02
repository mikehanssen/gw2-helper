import { z } from 'zod'

export const WIKI_ORIGIN = 'https://wiki.guildwars2.com'
const WIKI_HOST = 'wiki.guildwars2.com'
const MAX_BOUND = 20_000

/** Only the official wiki may load inside the app's wiki panel. */
export function isWikiUrl(url: string): boolean {
  if (!URL.canParse(url)) return false
  const parsed = new URL(url)
  return parsed.protocol === 'https:' && parsed.hostname === WIKI_HOST && parsed.username === '' && parsed.password === ''
}

/** "Gift_of_Expertise" → https://wiki.guildwars2.com/wiki/Gift_of_Expertise */
export function toWikiUrl(wikiPath: string): string {
  return `${WIKI_ORIGIN}/wiki/${wikiPath}`
}

/**
 * Wiki path for a page title that may not exist (e.g. daily achievements): the wiki jumps straight to an
 * exact title match and shows search results otherwise. Titles can contain `?`, `#` and `/`, so they are encoded.
 */
export function toWikiSearchPath(title: string): string {
  return `Special:Search/${encodeURIComponent(title.trim().replace(/ /g, '_'))}`
}

/** Path of an existing page from its title: "Mystic Coin" → "Mystic_Coin". Keeps `:` and `/` readable, encodes `?`, `#` etc. */
export function toWikiPagePath(title: string): string {
  return encodeURIComponent(title.trim().replace(/ /g, '_'))
    .replace(/%3A/gi, ':')
    .replace(/%2F/gi, '/')
}

export type LinkTarget = 'wiki-panel' | 'system-browser' | 'blocked'

/** Where a link clicked inside the wiki panel goes: wiki pages stay, other https pages open in the browser. */
export function classifyWikiPanelLink(url: string): LinkTarget {
  if (isWikiUrl(url)) return 'wiki-panel'
  if (URL.canParse(url) && new URL(url).protocol === 'https:') return 'system-browser'
  return 'blocked'
}

/** A page path such as "Gift_of_Blood" or "Recipe:_Legendary_Obsidian_Armor"; never a URL. */
export const wikiPathSchema = z.string().regex(/^[^\s?#<>"]{1,300}$/).refine((path) => !path.includes('://'))

/** Parser output of a wiki page, as returned by the MediaWiki parse API. Untrusted HTML: sanitize before display. */
export interface WikiArticle {
  title: string
  html: string
}

export const WIKI_SEARCH_MIN_LENGTH = 2

/** Free text typed into the search bar; it only ever becomes a query-string value. */
export const wikiSearchQuerySchema = z.string().trim().min(WIKI_SEARCH_MIN_LENGTH).max(100)

export interface WikiSearchResult {
  title: string
  /** Page path for `toWikiUrl`, e.g. "Mystic_Coin". */
  path: string
  /** Plain-text excerpt around the match; empty for title matches. */
  snippet: string
}

export const wikiUrlSchema = z.string().max(2_000).refine(isWikiUrl, 'Only wiki.guildwars2.com pages can open here.')

export const wikiBoundsSchema = z.object({
  x: z.number().int().min(0).max(MAX_BOUND),
  y: z.number().int().min(0).max(MAX_BOUND),
  width: z.number().int().min(0).max(MAX_BOUND),
  height: z.number().int().min(0).max(MAX_BOUND)
})

export type WikiBounds = z.infer<typeof wikiBoundsSchema>

export interface WikiState {
  isOpen: boolean
  url: string | null
  title: string
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
}

export const CLOSED_WIKI_STATE: WikiState = {
  isOpen: false,
  url: null,
  title: '',
  isLoading: false,
  canGoBack: false,
  canGoForward: false
}
