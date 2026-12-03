import TurndownService from 'turndown'
import { defaultUrlTransform } from 'react-markdown'

export interface WikiInfoboxRow {
  label: string
  /** Inline markdown. */
  value: string
  /** Set when the value is an item rarity, e.g. "exotic", so it can be coloured like the wiki does. */
  rarity: string | null
}

/** The wiki's item/achievement infobox, lifted out of the article so it can sit beside the text. */
export interface WikiInfobox {
  title: string
  iconUrl: string | null
  rows: WikiInfoboxRow[]
}

export interface WikiMarkdownArticle {
  markdown: string
  infobox: WikiInfobox | null
}

const RARITIES = ['junk', 'basic', 'fine', 'masterwork', 'rare', 'exotic', 'ascended', 'legendary']

/** Decorative or page-only: the giant quote mark by in-game descriptions, float clearers and the table of contents. */
const DECORATIVE_SELECTOR = ['[style*="position: absolute"]', '[style*="position:absolute"]', '.clear', '.toc'].join(', ')

/** Chat link type codes, as the wiki's own `gamelink` script encodes them. */
const GAME_LINK_TYPES: Readonly<Record<string, number>> = {
  item: 2,
  text: 3,
  map: 4,
  skill: 6,
  trait: 7,
  recipe: 9,
  skin: 10,
  outfit: 11
}
const ITEM_LINK_TYPE = 2

/**
 * The wiki fills `.gamelink` spans with a script, which sanitizing removes; rebuild the chat code here.
 * Item 77433 → "[&AgF5LgEA]".
 */
export function encodeGameLink(type: string, id: number): string | null {
  const typeCode = GAME_LINK_TYPES[type.trim().toLowerCase()]
  if (!typeCode || !Number.isSafeInteger(id) || id <= 0) return null
  const idBytes: number[] = []
  for (let rest = id; rest > 0; rest = Math.floor(rest / 256)) idBytes.push(rest % 256)
  while (idBytes.length < 4 || idBytes.length % 2 !== 0) idBytes.push(0)
  const bytes = [typeCode, ...(typeCode === ITEM_LINK_TYPE ? [1] : []), ...idBytes]
  return `[&${btoa(String.fromCharCode(...bytes))}]`
}

function fillGameLinks(root: ParentNode): void {
  for (const span of root.querySelectorAll<HTMLElement>('.gamelink[data-type][data-id]')) {
    const code = encodeGameLink(span.dataset.type ?? '', Number(span.dataset.id))
    if (code) span.textContent = code
  }
}

function isNestedTable(node: Node): boolean {
  const table = node instanceof Element ? node.closest('table') : null
  return Boolean(table?.parentElement?.closest('table'))
}

function columnCount(row: HTMLTableRowElement): number {
  return Array.from(row.cells).reduce((total, cell) => total + Math.max(1, cell.colSpan), 0)
}

/** Markdown tables only hold one line per cell; nested tables collapse into "a; b" text inside their cell. */
function addTableRules(service: TurndownService): void {
  service.addRule('tableSection', {
    filter: ['thead', 'tbody', 'tfoot'],
    replacement: (content) => content
  })
  service.addRule('tableCaption', { filter: 'caption', replacement: () => '' })
  service.addRule('tableCell', {
    filter: ['th', 'td'],
    replacement: (content, node) => {
      const text = content.replace(/\s*\n+\s*/g, ' ').trim()
      if (isNestedTable(node)) return `${text} `
      const isFirst = node.previousElementSibling === null
      return `${isFirst ? '| ' : ' '}${text.replace(/\|/g, '\\|')} |`
    }
  })
  service.addRule('tableRow', {
    filter: 'tr',
    replacement: (content, node) => {
      if (isNestedTable(node)) return `${content.trim()}; `
      const row = node as HTMLTableRowElement
      const isHeader = row.parentElement?.closest('table')?.rows[0] === row
      const separator = isHeader ? `\n|${' --- |'.repeat(columnCount(row))}` : ''
      return `\n${content}${separator}`
    }
  })
  service.addRule('table', {
    filter: 'table',
    replacement: (content, node) => (isNestedTable(node) ? content.trim().replace(/;$/, '') : `\n\n${content.trim()}\n\n`)
  })
}

function createTurndown(): TurndownService {
  const service = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*' })
  addTableRules(service)
  return service
}

const turndown = createTurndown()

function toInlineMarkdown(nodes: readonly Node[]): string {
  const wrapper = document.createElement('div')
  wrapper.append(...nodes.map((node) => node.cloneNode(true)))
  return turndown.turndown(wrapper).replace(/\s*\n+\s*/g, ' ').trim()
}

function readRows(infobox: Element): WikiInfoboxRow[] {
  return Array.from(infobox.querySelectorAll('dt')).map((term) => {
    const values: Element[] = []
    for (let next = term.nextElementSibling; next?.tagName === 'DD'; next = next.nextElementSibling) values.push(next)
    const text = values.map((value) => value.textContent?.trim() ?? '').join(' ').toLowerCase()
    return {
      label: term.textContent?.trim() ?? '',
      value: values.map((value) => toInlineMarkdown(Array.from(value.childNodes))).join(', '),
      rarity: RARITIES.includes(text) ? text : null
    }
  })
}

function readInfobox(infobox: Element): WikiInfobox {
  return {
    title: infobox.querySelector('.heading')?.textContent?.trim() ?? '',
    iconUrl: infobox.querySelector('.infobox-icon img')?.getAttribute('src') ?? null,
    rows: readRows(infobox).filter((row) => row.label !== '' && row.value !== '')
  }
}

/**
 * Turns a sanitized wiki fragment (see `prepareWikiHtml`) into markdown, with the first infobox lifted out as
 * structured data. The fragment is left untouched.
 */
export function toWikiMarkdown(fragment: DocumentFragment): WikiMarkdownArticle {
  const root = fragment.cloneNode(true) as DocumentFragment
  for (const element of root.querySelectorAll(DECORATIVE_SELECTOR)) element.remove()
  fillGameLinks(root)
  const infoboxElement = root.querySelector('.infobox')
  const infobox = infoboxElement ? readInfobox(infoboxElement) : null
  infoboxElement?.remove()
  return { markdown: turndown.turndown(root).trim(), infobox }
}

/** Only https URLs survive into rendered markdown; everything else becomes an inert empty link. */
export function toSafeMarkdownUrl(url: string): string {
  const safe = defaultUrlTransform(url)
  return URL.canParse(safe) && new URL(safe).protocol === 'https:' ? safe : ''
}
