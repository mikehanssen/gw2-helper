import { describe, expect, it, vi } from 'vitest'
import { Gw2ApiError, createGw2Client } from '@main/gw2/gw2-client.ts'
import { VALID_API_KEY, buildGw2Account, buildTokenInfo } from '@main/test-fixtures.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('createGw2Client', () => {
  it('test_getTokenInfo_success_sendsBearerHeaderAndParsesBody', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(buildTokenInfo()))
    const client = createGw2Client(fetchMock)

    await expect(client.getTokenInfo(VALID_API_KEY)).resolves.toEqual(buildTokenInfo())

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/tokeninfo')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAccount_extraFields_areStripped', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ...buildGw2Account(), age: 123 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).resolves.toEqual(buildGw2Account())
  })

  it('test_getTokenInfo_unauthorized_throwsWithApiMessageAndStatus', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'Invalid access token' }, 401))

    await expect(createGw2Client(fetchMock).getTokenInfo(VALID_API_KEY)).rejects.toMatchObject({
      name: 'Gw2ApiError',
      message: 'Invalid access token',
      status: 401
    })
  })

  it('test_getAccount_malformedBody_throwsGw2ApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ id: 42 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).rejects.toBeInstanceOf(Gw2ApiError)
  })

  it('test_getAccount_nonJsonBody_throwsGw2ApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>maintenance</html>', { status: 200 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).rejects.toBeInstanceOf(Gw2ApiError)
  })

  it('test_getTokenInfo_networkFailure_throwsWithNullStatus', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'))

    await expect(createGw2Client(fetchMock).getTokenInfo(VALID_API_KEY)).rejects.toMatchObject({ status: null })
  })

  it('test_accountEndpoints_requestExpectedPaths', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse([]))
    const client = createGw2Client(fetchMock)

    await Promise.all([
      client.getMaterials(VALID_API_KEY),
      client.getBank(VALID_API_KEY),
      client.getSharedInventory(VALID_API_KEY),
      client.getCharacters(VALID_API_KEY),
      client.getWallet(VALID_API_KEY),
      client.getAccountAchievements(VALID_API_KEY),
      client.getAccountMasteries(VALID_API_KEY),
      client.getAccountRecipes(VALID_API_KEY),
      client.getLegendaryArmory(VALID_API_KEY)
    ])

    expect(fetchMock.mock.calls.map(([url]) => String(url).replace('https://api.guildwars2.com/v2', ''))).toEqual([
      '/account/materials',
      '/account/bank',
      '/account/inventory',
      '/characters?ids=all',
      '/account/wallet',
      '/account/achievements',
      '/account/masteries',
      '/account/recipes',
      '/account/legendaryarmory'
    ])
  })

  it('test_getBank_emptySlots_areKeptAsNull', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([null, { id: 1, count: 2, binding: 'Account' }]))

    await expect(createGw2Client(fetchMock).getBank(VALID_API_KEY)).resolves.toEqual([null, { id: 1, count: 2 }])
  })

  it('test_getCharacters_missingCraftingAndBags_defaultsToEmpty', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([{ name: 'Test Character', level: 80 }]))

    await expect(createGw2Client(fetchMock).getCharacters(VALID_API_KEY)).resolves.toEqual([
      { name: 'Test Character', crafting: [], bags: [], equipment: [] }
    ])
  })

  it('test_getMaterials_bindingAndExtraFields_keepCategory', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ id: 19721, category: 37, binding: 'Account', count: 0 }]))

    await expect(createGw2Client(fetchMock).getMaterials(VALID_API_KEY)).resolves.toEqual([
      { id: 19721, category: 37, count: 0 }
    ])
  })

  it('test_getMaterialCategories_publicEndpoint_requestsAllWithoutKey', async () => {
    const category = { id: 5, name: 'Basic Crafting Materials', items: [19699], order: 0 }
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([category]))

    await expect(createGw2Client(fetchMock).getMaterialCategories()).resolves.toEqual([category])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/materials?ids=all')
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getPrices_publicEndpoint_sendsNoAuthorizationHeader', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ id: 19721, buys: { unit_price: 1 }, sells: { unit_price: 2 } }], 206))

    await expect(createGw2Client(fetchMock).getPrices([19721, 19675])).resolves.toEqual([
      { id: 19721, buys: { unit_price: 1 }, sells: { unit_price: 2 } }
    ])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/commerce/prices?ids=19721,19675')
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getPrices_noIds_skipsRequest', async () => {
    const fetchMock = vi.fn<typeof fetch>()

    await expect(createGw2Client(fetchMock).getPrices([])).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('test_getItems_manyIds_pagesBy200WithoutKey', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse([{ id: 1, name: 'Item' }]))
    const ids = Array.from({ length: 450 }, (_, index) => index + 1)

    const items = await createGw2Client(fetchMock).getItems(ids)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(items).toHaveLength(3)
    for (const [, init] of fetchMock.mock.calls) expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })
})

