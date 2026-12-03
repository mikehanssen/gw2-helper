// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { prepareWikiHtml } from '@renderer/lib/wiki-html.ts'
import { encodeGameLink, toSafeMarkdownUrl, toWikiMarkdown } from '@renderer/lib/wiki-markdown.ts'

function convert(html: string) {
  return toWikiMarkdown(prepareWikiHtml(html))
}

const ARCANE_DUST_HTML =
  '<div class="mw-content-ltr mw-parser-output" lang="en" dir="ltr"><div class="infobox item">' +
  '<div class="infobox-icon"><span typeof="mw:File"><a href="/wiki/File:Arcane_Dust.png"><img src="/images/thumb/5/50/Arcane_Dust.png/40px-Arcane_Dust.png" width="40"></a></span></div>' +
  '<p class="heading">Arcane Dust</p><div class="wrapper">' +
  '<dl><dt><a href="/wiki/Item" title="Item">Item type</a></dt><dd><a href="/wiki/Gizmo" title="Gizmo">Gizmo</a></dd>' +
  '<dt><a href="/wiki/Item#Rarity">Rarity</a></dt><dd><span class="noexcerpt" style="display:none">F</span><span style="color: var(--gw2w-rarity-exotic, #FFA405)"><b>Exotic</b></span></dd>' +
  '<dt>Binding</dt><dd><a href="/wiki/Account_Bound">Account Bound</a></dd>' +
  '<dt><a href="/wiki/Chat_link_format">Game link</a></dt><dd><span class="gamelink" id="gamelink-1" data-type="item" data-id="77433" title="77433"></span><script>alert(1)</script></dd></dl>' +
  '</div><div class="clear" style="clear: both;"></div></div>' +
  '<blockquote><div style="position: absolute; font: bold 5em serif;">“</div><div><p>A component used to create a <a href="/wiki/Spirit_Quest_Tonic">Spirit Quest Tonic</a>.</p></div></blockquote>' +
  '<h2>Acquisition</h2><ul><li>Crafted</li></ul></div>'

describe('toWikiMarkdown', () => {
  it('test_toWikiMarkdown_infobox_isLiftedOutWithRows', () => {
    const { infobox, markdown } = convert(ARCANE_DUST_HTML)

    expect(infobox?.title).toBe('Arcane Dust')
    expect(infobox?.iconUrl).toBe('https://wiki.guildwars2.com/images/thumb/5/50/Arcane_Dust.png/40px-Arcane_Dust.png')
    expect(infobox?.rows).toEqual([
      { label: 'Item type', value: '[Gizmo](https://wiki.guildwars2.com/wiki/Gizmo "Gizmo")', rarity: null },
      { label: 'Rarity', value: '**Exotic**', rarity: 'exotic' },
      { label: 'Binding', value: '[Account Bound](https://wiki.guildwars2.com/wiki/Account_Bound)', rarity: null },
      { label: 'Game link', value: '\\[&AgF5LgEA\\]', rarity: null }
    ])
    expect(markdown).not.toContain('Arcane Dust')
  })

  it('test_toWikiMarkdown_body_becomesMarkdownWithoutDecoration', () => {
    const { markdown } = convert(ARCANE_DUST_HTML)

    expect(markdown).toContain('> A component used to create a [Spirit Quest Tonic](https://wiki.guildwars2.com/wiki/Spirit_Quest_Tonic).')
    expect(markdown).toContain('## Acquisition')
    expect(markdown).toMatch(/^- +Crafted$/m)
    expect(markdown).not.toMatch(/“|<|alert/)
  })

  it('test_toWikiMarkdown_noInfobox_returnsNullInfobox', () => {
    expect(convert('<p>Plain <b>text</b></p>')).toEqual({ markdown: 'Plain **text**', infobox: null })
  })

  it('test_toWikiMarkdown_table_becomesGfmTable', () => {
    const { markdown } = convert(
      '<table><tbody><tr><th>Item</th><th>Qty</th></tr><tr><td>A|B</td><td>2</td></tr></tbody></table>'
    )

    expect(markdown).toBe('| Item | Qty |\n| --- | --- |\n| A\\|B | 2 |')
  })

  it('test_toWikiMarkdown_nestedTable_collapsesIntoCell', () => {
    const { markdown } = convert(
      '<table><tr><th>Recipe</th></tr><tr><td><table><tr><td>1</td><td>Ore</td></tr><tr><td>2</td><td>Log</td></tr></table></td></tr></table>'
    )

    expect(markdown).toBe('| Recipe |\n| --- |\n| 1 Ore; 2 Log |')
  })
})

describe('encodeGameLink', () => {
  it('test_encodeGameLink_item_matchesWikiCode', () => {
    expect(encodeGameLink('item', 77433)).toBe('[&AgF5LgEA]')
  })

  it('test_encodeGameLink_unknownTypeOrBadId_returnsNull', () => {
    expect(encodeGameLink('pet', 1)).toBeNull()
    expect(encodeGameLink('item', Number.NaN)).toBeNull()
    expect(encodeGameLink('item', 0)).toBeNull()
  })
})

describe('toSafeMarkdownUrl', () => {
  it('test_toSafeMarkdownUrl_httpsUrl_isKept', () => {
    expect(toSafeMarkdownUrl('https://wiki.guildwars2.com/wiki/Gizmo')).toBe('https://wiki.guildwars2.com/wiki/Gizmo')
  })

  it('test_toSafeMarkdownUrl_unsafeOrRelativeUrls_areEmptied', () => {
    expect(toSafeMarkdownUrl('javascript:alert(1)')).toBe('')
    expect(toSafeMarkdownUrl('http://example.com')).toBe('')
    expect(toSafeMarkdownUrl('/wiki/Gizmo')).toBe('')
  })
})
