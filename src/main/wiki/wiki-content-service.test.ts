import { describe, expect, it, vi } from 'vitest'
import {
  buildParseUrl,
  buildSearchUrls,
  createWikiContentService,
  mergeSearchResults,
  snippetToText
} from '@main/wiki/wiki-content-service.ts'

const START = new Date('2026-12-01T12:00:00.000Z')
const HOUR_MS = 60 * 60 * 1000

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const ARTICLE = { parse: { title: 'Gift of Blood', pageid: 1, text: '<div class="mw-parser-output"><p>Hi</p></div>' } }

describe('buildParseUrl', () => {
  it('test_buildParseUrl_pathOnlyBecomesPageParameterOnWikiOrigin', () => {
    const url = new URL(buildParseUrl('Recipe:_Legendary_Obsidian_Armor&action=edit'))

    expect(url.origin).toBe('https://wiki.guildwars2.com')
    expect(url.pathname).toBe('/api.php')
    expect(url.searchParams.get('page')).toBe('Recipe:_Legendary_Obsidian_Armor&action=edit')
    expect(url.searchParams.get('action')).toBe('parse')
  })
})

describe('createWikiContentService', () => {
  it('test_getArticle_success_returnsTitleAndHtml', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(ARTICLE))

    await expect(createWikiContentService({ fetchImpl: fetchMock }).getArticle('Gift_of_Blood')).resolves.toEqual({
      title: 'Gift of Blood',
      html: '<div class="mw-parser-output"><p>Hi</p></div>'
    })
  })

  it('test_getArticle_sendsIdentifyingUserAgent', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(ARTICLE))

    await createWikiContentService({ fetchImpl: fetchMock, userAgent: 'GW-Helper/9.9' }).getArticle('Gift_of_Blood')

    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('User-Agent')).toBe('GW-Helper/9.9')
  })

  it('test_getArticle_repeatedAndConcurrent_fetchesOnceWithinTtl', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse(ARTICLE))
    let now = START
    const service = createWikiContentService({ fetchImpl: fetchMock, now: () => now })

    await Promise.all([service.getArticle('Gift_of_Blood'), service.getArticle('Gift_of_Blood')])
    await service.getArticle('Gift_of_Blood')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    now = new Date(START.getTime() + 2 * HOUR_MS)
    await service.getArticle('Gift_of_Blood')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('test_getArticle_missingPage_throwsFriendlyMessage', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: { code: 'missingtitle', info: "doesn't exist" } }))

    await expect(createWikiContentService({ fetchImpl: fetchMock }).getArticle('Nope')).rejects.toMatchObject({
      name: 'WikiContentError',
      message: 'This page does not exist on the wiki.'
    })
  })

  it('test_getArticle_httpErrorOrNetworkFailure_throwsAndIsNotCached', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(jsonResponse(ARTICLE))
    const service = createWikiContentService({ fetchImpl: fetchMock })

    await expect(service.getArticle('Gift_of_Blood')).rejects.toThrow('HTTP 503')
    await expect(service.getArticle('Gift_of_Blood')).rejects.toThrow('Could not reach')
    await expect(service.getArticle('Gift_of_Blood')).resolves.toMatchObject({ title: 'Gift of Blood' })
  })

  it('test_getArticle_unexpectedBody_throws', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ nonsense: true }))

    await expect(createWikiContentService({ fetchImpl: fetchMock }).getArticle('X')).rejects.toThrow('Unexpected response')
  })
})

const PREFIX = { query: { prefixsearch: [{ ns: 0, title: 'Mystic Coin' }, { ns: 0, title: 'Mystic Coin/Feast of food' }] } }
const FULL_TEXT = {
  query: {
    search: [
      { ns: 0, title: 'Coin', snippet: 'For the item used in <span class="searchmatch">Mystic</span> Forge recipes' },
      { ns: 0, title: 'Mystic Coin', snippet: 'Zommoros&#039;s favorite' }
    ]
  }
}

function searchFetch(): ReturnType<typeof vi.fn<typeof fetch>> {
  return vi.fn<typeof fetch>().mockImplementation(async (input) =>
    jsonResponse(String(input).includes('prefixsearch') ? PREFIX : FULL_TEXT)
  )
}

describe('buildSearchUrls', () => {
  it('test_buildSearchUrls_queryOnlyBecomesSearchParameter', () => {
    const { prefix, fullText } = buildSearchUrls('coin&action=edit')

    expect(new URL(prefix).origin).toBe('https://wiki.guildwars2.com')
    expect(new URL(prefix).searchParams.get('pssearch')).toBe('coin&action=edit')
    expect(new URL(fullText).searchParams.get('srsearch')).toBe('coin&action=edit')
    expect(new URL(fullText).searchParams.get('action')).toBe('query')
  })
})

describe('snippetToText', () => {
  it('test_snippetToText_stripsTagsEntitiesAndWikitext', () => {
    expect(snippetToText('<span class="searchmatch">Mystic</span> &amp; [[Forge]]  {{x}} &#039;s')).toBe("Mystic & Forge x 's")
  })
})

describe('mergeSearchResults', () => {
  it('test_mergeSearchResults_titleMatchesFirstWithoutDuplicatesOrSubpages', () => {
    const results = mergeSearchResults(['Mystic Coin', 'Mystic Coin/Feast of food'], [
      { title: 'Coin', snippet: 'about coins' },
      { title: 'Mystic Coin', snippet: 'dupe' }
    ])

    expect(results).toEqual([
      { title: 'Mystic Coin', path: 'Mystic_Coin', snippet: '' },
      { title: 'Coin', path: 'Coin', snippet: 'about coins' }
    ])
  })
})

describe('search', () => {
  it('test_search_mergesBothListsAndCachesByNormalizedQuery', async () => {
    const fetchMock = searchFetch()
    const service = createWikiContentService({ fetchImpl: fetchMock })

    await expect(service.search('Mystic')).resolves.toEqual([
      { title: 'Mystic Coin', path: 'Mystic_Coin', snippet: '' },
      { title: 'Coin', path: 'Coin', snippet: 'For the item used in Mystic Forge recipes' }
    ])
    await service.search(' mystic ')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('test_search_oneRequestFails_returnsTheOtherHalf', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input) =>
      String(input).includes('prefixsearch') ? jsonResponse({}, 503) : jsonResponse(FULL_TEXT)
    )

    const results = await createWikiContentService({ fetchImpl: fetchMock }).search('mystic')
    expect(results.map((result) => result.title)).toEqual(['Coin', 'Mystic Coin'])
  })

  it('test_search_bothFail_throwsAndIsNotCached', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'))
    const service = createWikiContentService({ fetchImpl: fetchMock })

    await expect(service.search('mystic')).rejects.toThrow('Could not reach')
    await expect(service.search('mystic')).rejects.toThrow('Could not reach')
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
})
