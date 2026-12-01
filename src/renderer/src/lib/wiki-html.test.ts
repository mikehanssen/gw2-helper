// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { UnsafeWikiHtmlError, prepareWikiHtml } from '@renderer/lib/wiki-html.ts'

function render(html: string): HTMLDivElement {
  const container = document.createElement('div')
  container.append(prepareWikiHtml(html))
  return container
}

describe('prepareWikiHtml', () => {
  it('test_prepareWikiHtml_scriptsHandlersAndForms_areRemoved', () => {
    const container = render(
      '<p onclick="alert(1)">Text<script>alert(2)</script></p><img src="x" onerror="alert(3)"><form><input></form><iframe src="https://evil.example"></iframe>'
    )

    expect(container.innerHTML).not.toMatch(/script|onclick|onerror|<form|<input|<iframe/)
    expect(container.textContent).toBe('Text')
  })

  it('test_prepareWikiHtml_navEquipEditAndHidden_areRemoved', () => {
    const container = render(
      '<div class="mw-parser-output"><div class="infobox item">Infobox</div><h2>Acquisition<span class="mw-editsection">[edit]</span></h2>' +
        '<span class="wikipopup" style="display:none;">Popup</span><div class="nav mech1 wide">Navbox</div><table class="equip"><tbody><tr><td>Equip</td></tr></tbody></table><p>Body</p></div>'
    )

    expect(container.textContent).toBe('InfoboxAcquisitionBody')
    expect(container.querySelector('.infobox')).not.toBeNull()
  })

  it('test_prepareWikiHtml_relativeUrls_becomeAbsoluteOnWiki', () => {
    const container = render(
      '<a href="/wiki/Vial_of_Blood">Vial</a><img src="/images/a.png" srcset="/images/a2.png 2x, /images/a3.png 3x">'
    )

    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://wiki.guildwars2.com/wiki/Vial_of_Blood')
    const image = container.querySelector('img')
    expect(image?.getAttribute('src')).toBe('https://wiki.guildwars2.com/images/a.png')
    expect(image?.getAttribute('srcset')).toBe(
      'https://wiki.guildwars2.com/images/a2.png 2x, https://wiki.guildwars2.com/images/a3.png 3x'
    )
    expect(image?.getAttribute('loading')).toBe('lazy')
  })

  it('test_prepareWikiHtml_javascriptUrlsIdsAndTargets_areRemoved', () => {
    const container = render('<a href="javascript:alert(1)" id="achievement-5" target="_blank">Bad</a>')
    const anchor = container.querySelector('a')

    expect(anchor?.hasAttribute('href')).toBe(false)
    expect(anchor?.hasAttribute('id')).toBe(false)
    expect(anchor?.hasAttribute('target')).toBe(false)
  })

  it('test_prepareWikiHtml_liveGiftOfBloodShape_keepsContentWithoutNavbox', () => {
    const container = render(
      '<div class="mw-content-ltr mw-parser-output" lang="en" dir="ltr"><p><span class="wikipopup" style="display:none;">Purchase this recipe</span></p>' +
        '<div class="infobox item"><div class="infobox-icon"><img src="/images/thumb/a.png" width="64"></div></div>' +
        '<p><b>Gift of Blood</b> is a <a href="/wiki/Gift" title="Gift">gift</a>.</p><div class="nav mech1 wide"><table><tbody><tr><td>Gifts</td></tr></tbody></table></div></div>'
    )

    expect(container.querySelector('.nav')).toBeNull()
    expect(container.querySelector('.wikipopup')).toBeNull()
    expect(container.querySelector('.infobox img')?.getAttribute('src')).toBe('https://wiki.guildwars2.com/images/thumb/a.png')
    expect(container.textContent).toBe('Gift of Blood is a gift.')
  })

  it('test_UnsafeWikiHtmlError_hasUserFacingMessage', () => {
    expect(new UnsafeWikiHtmlError().message).toBe('The wiki content could not be displayed safely.')
  })
})
