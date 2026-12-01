import DOMPurify from 'dompurify'
import { WIKI_ORIGIN } from '@shared/wiki.ts'

/** Navboxes and equipment templates repeat what the app already shows; edit links and hidden popups are noise. */
const REMOVED_SELECTOR = ['.nav', '.equip', '.mw-editsection', '[style*="display:none"]', '[style*="display: none"]'].join(', ')

/** Nothing interactive or executable from the wiki may reach the app's DOM. */
const FORBID_TAGS = ['script', 'style', 'link', 'meta', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed']
/** Wiki ids could collide with the app's own ids (e.g. `getElementById` for highlighted rows). */
const FORBID_ATTR = ['id', 'name', 'target']

const PAGE_BASE = `${WIKI_ORIGIN}/wiki/`

function toAbsolute(url: string): string | null {
  if (!URL.canParse(url, PAGE_BASE)) return null
  const absolute = new URL(url, PAGE_BASE)
  return absolute.protocol === 'https:' ? absolute.toString() : null
}

function rewriteSrcset(srcset: string): string {
  return srcset
    .split(',')
    .flatMap((candidate) => {
      const [url = '', ...descriptor] = candidate.trim().split(/\s+/)
      const absolute = toAbsolute(url)
      return absolute ? [[absolute, ...descriptor].join(' ')] : []
    })
    .join(', ')
}

/** Relative wiki links (`/wiki/…`, `/images/…`) would otherwise resolve against the app's own origin. */
function absolutizeUrls(root: DocumentFragment): void {
  for (const element of root.querySelectorAll<HTMLElement>('[href]')) {
    const absolute = toAbsolute(element.getAttribute('href') ?? '')
    if (absolute) element.setAttribute('href', absolute)
    else element.removeAttribute('href')
  }
  for (const element of root.querySelectorAll<HTMLElement>('[src]')) {
    const absolute = toAbsolute(element.getAttribute('src') ?? '')
    if (absolute) element.setAttribute('src', absolute)
    else element.remove()
  }
  for (const element of root.querySelectorAll<HTMLElement>('[srcset]')) {
    element.setAttribute('srcset', rewriteSrcset(element.getAttribute('srcset') ?? ''))
  }
  for (const image of root.querySelectorAll('img')) image.setAttribute('loading', 'lazy')
}

export class UnsafeWikiHtmlError extends Error {
  constructor() {
    super('The wiki content could not be displayed safely.')
    this.name = 'UnsafeWikiHtmlError'
  }
}

/**
 * Defence in depth: DOMPurify silently degrades on DOMs it doesn't fully support, so verify its result
 * instead of trusting it. Anything executable left over means nothing is rendered at all.
 */
function assertSanitized(root: DocumentFragment): void {
  if (root.querySelector(FORBID_TAGS.join(', '))) throw new UnsafeWikiHtmlError()
  for (const element of root.querySelectorAll('*')) {
    for (const attribute of element.getAttributeNames()) {
      if (attribute.startsWith('on') || FORBID_ATTR.includes(attribute)) throw new UnsafeWikiHtmlError()
    }
  }
}

/**
 * Turns the wiki's parser output (untrusted HTML) into a sanitized fragment: scripts, forms and ids removed,
 * `.nav`/`.equip` blocks dropped and every URL made absolute on the wiki.
 */
export function prepareWikiHtml(html: string): DocumentFragment {
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true, FORBID_TAGS, FORBID_ATTR })
  assertSanitized(fragment)
  for (const element of fragment.querySelectorAll(REMOVED_SELECTOR)) element.remove()
  absolutizeUrls(fragment)
  return fragment
}
