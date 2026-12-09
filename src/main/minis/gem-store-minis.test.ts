import { describe, expect, it, vi } from 'vitest'
import { fetchGemStoreMiniItemIds } from '@main/minis/gem-store-minis.ts'
import { buildAskUrl } from '@main/wiki/semantic-ask.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function askBody(idsByTitle: Readonly<Record<string, number[]>>, continueOffset?: number) {
  const results = Object.fromEntries(
    Object.entries(idsByTitle).map(([title, ids]) => [title, { printouts: { 'Has game id': ids } }])
  )
  return { ...(continueOffset === undefined ? {} : { 'query-continue-offset': continueOffset }), query: { results } }
}

describe('fetchGemStoreMiniItemIds', () => {
  it('test_fetch_bothCategories_mergesItemIds', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url) =>
      String(url).includes('Gem+Store')
        ? jsonResponse(askBody({ 'Mini Llama': [63872] }))
        : jsonResponse(askBody({ 'Mini Aetherblade Admiral': [42953, 82188] }))
    )

    const ids = await fetchGemStoreMiniItemIds(fetchMock)

    expect([...ids].sort()).toEqual([42953, 63872, 82188])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('test_fetch_continueOffset_requestsNextPage', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (url) =>
        String(url).includes('Black+Lion')
          ? jsonResponse({ query: { results: [] } })
          : jsonResponse(String(url).includes('offset%3D500') ? askBody({ 'Mini B': [2] }) : askBody({ 'Mini A': [1] }, 500))
      )

    const ids = await fetchGemStoreMiniItemIds(fetchMock)

    expect([...ids].sort()).toEqual([1, 2])
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('test_fetch_emptyResultsArray_returnsEmptySet', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse({ query: { results: [] } }))

    await expect(fetchGemStoreMiniItemIds(fetchMock)).resolves.toEqual(new Set())
  })

  it('test_fetch_httpError_rejects', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 503))

    await expect(fetchGemStoreMiniItemIds(fetchMock)).rejects.toThrow('HTTP 503')
  })

  it('test_buildAskUrl_staysOnWikiOrigin', () => {
    expect(buildAskUrl('[[Category:Gem Store miniatures]]|?Has game id', 0)).toMatch(/^https:\/\/wiki\.guildwars2\.com\/api\.php\?action=ask&/)
  })
})
