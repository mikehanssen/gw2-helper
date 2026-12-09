import { describe, expect, it, vi } from 'vitest'
import { fetchMiniAcquisitionData } from '@main/minis/mini-acquisitions.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function askBody(results: Readonly<Record<string, unknown>>) {
  return { query: { results: Object.fromEntries(Object.entries(results).map(([title, printouts]) => [title, { printouts }])) } }
}

function record(fields: Readonly<Record<string, unknown[]>>) {
  return Object.fromEntries(Object.entries(fields).map(([key, item]) => [key, { item }]))
}

const VENDOR_BODY = askBody({
  'ACLM-0403#vendor4': {
    'Sells item': [{ fulltext: 'Mini Red Siege Golem' }],
    'Has game id': [39712],
    'Has item cost': [
      record({ 'Has item value': ['100,000'], 'Has item currency': ['Coin'] }),
      record({ 'Has item value': ['25'], 'Has item currency': ['Guild Commendation'] }),
      record({ 'Has item value': ['n/a'], 'Has item currency': ['Karma'] })
    ]
  },
  'Broken#vendor1': { 'Sells item': [], 'Has game id': [], 'Has item cost': [] }
})

const RECIPE_BODY = askBody({
  'Mini Fancy Llama#recipe1': {
    'Has output game id': [69645],
    'Has ingredient with id': [
      record({ 'Has ingredient name': [{ fulltext: 'Mini Llama' }], 'Has ingredient quantity': [3], 'Has ingredient id': [63872] }),
      record({
        'Has ingredient name': [{ fulltext: 'Essence of Llamatic Elegance' }],
        'Has ingredient quantity': [1],
        'Has ingredient id': [69647]
      })
    ]
  }
})

const ITEM_BODY = askBody({
  'Guild Commendation': { 'Has game id': [], 'Has canonical name': ['Guild Commendation'] }
})

function routedFetch() {
  return vi.fn<typeof fetch>().mockImplementation(async (url) => {
    const query = new URL(String(url)).searchParams.get('query') ?? ''
    if (query.startsWith('[[Sells item')) return jsonResponse(VENDOR_BODY)
    if (query.startsWith('[[Has context::Recipe]]')) return jsonResponse(RECIPE_BODY)
    return jsonResponse(ITEM_BODY)
  })
}

describe('fetchMiniAcquisitionData', () => {
  it('test_fetch_vendorOffers_parsesAmountsAndSkipsInvalid', async () => {
    const result = await fetchMiniAcquisitionData(routedFetch())

    expect(result.vendorOffers).toEqual([
      {
        itemId: 39712,
        itemName: 'Mini Red Siege Golem',
        costs: [
          { name: 'Coin', amount: 100_000 },
          { name: 'Guild Commendation', amount: 25 }
        ]
      }
    ])
  })

  it('test_fetch_forgeRecipes_readsIngredientsAndResolvesItemIds', async () => {
    const result = await fetchMiniAcquisitionData(routedFetch())

    expect(result.forgeRecipes).toEqual([
      {
        itemId: 69645,
        ingredients: [
          { name: 'Mini Llama', amount: 3 },
          { name: 'Essence of Llamatic Elegance', amount: 1 }
        ]
      }
    ])
    expect(result.itemIdsByName.get('Mini Llama')).toEqual([63872])
  })

  it('test_fetch_itemLookup_onlyAsksForVendorCurrenciesWithoutKnownIds', async () => {
    const fetchMock = routedFetch()

    await fetchMiniAcquisitionData(fetchMock)

    const lookups = fetchMock.mock.calls
      .map(([url]) => new URL(String(url)).searchParams.get('query') ?? '')
      .filter((query) => query.startsWith('[[Has context::Item]]'))
    expect(lookups).toHaveLength(1)
    expect(lookups[0]).toContain('[[Has canonical name::Coin||Guild Commendation]]')
    expect(lookups[0]).not.toContain('Mini Llama')
  })

  it('test_fetch_itemLookup_neverSendsUnsafeNames', async () => {
    const fetchMock = routedFetch()
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse(
        askBody({
          'X#vendor1': {
            'Sells item': [{ fulltext: 'Mini X' }],
            'Has game id': [1],
            'Has item cost': [record({ 'Has item value': ['1'], 'Has item currency': ['Evil]]|[[Category:Y'] })]
          }
        })
      )
    )

    await fetchMiniAcquisitionData(fetchMock)

    const queries = fetchMock.mock.calls.map(([url]) => new URL(String(url)).searchParams.get('query') ?? '')
    expect(queries.some((query) => query.includes('Evil'))).toBe(false)
  })

  it('test_fetch_httpError_rejects', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 503))

    await expect(fetchMiniAcquisitionData(fetchMock)).rejects.toThrow('HTTP 503')
  })
})
