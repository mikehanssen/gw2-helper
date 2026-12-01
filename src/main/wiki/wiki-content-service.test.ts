import { describe, expect, it, vi } from 'vitest'
import { buildParseUrl, createWikiContentService } from '@main/wiki/wiki-content-service.ts'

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
