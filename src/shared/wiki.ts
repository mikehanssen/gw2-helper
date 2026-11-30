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

export type LinkTarget = 'wiki-panel' | 'system-browser' | 'blocked'

/** Where a link clicked inside the wiki panel goes: wiki pages stay, other https pages open in the browser. */
export function classifyWikiPanelLink(url: string): LinkTarget {
  if (isWikiUrl(url)) return 'wiki-panel'
  if (URL.canParse(url) && new URL(url).protocol === 'https:') return 'system-browser'
  return 'blocked'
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
