import { describe, expect, it, vi } from 'vitest'
import { Gw2ApiError, Gw2NetworkError, createGw2Client } from '@main/gw2/gw2-client.ts'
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

  it('test_getTokenInfo_networkFailure_throwsGw2NetworkError', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'))

    await expect(createGw2Client(fetchMock).getTokenInfo(VALID_API_KEY)).rejects.toBeInstanceOf(Gw2NetworkError)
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
      client.getLegendaryArmory(VALID_API_KEY),
      client.getAccountMinis(VALID_API_KEY)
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
      '/account/legendaryarmory',
      '/account/minis'
    ])
  })

  it('test_getBank_emptySlots_areKeptAsNull', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([null, { id: 1, count: 2, binding: 'Account' }]))

    await expect(createGw2Client(fetchMock).getBank(VALID_API_KEY)).resolves.toEqual([null, { id: 1, count: 2 }])
  })

  it('test_getCharacters_missingCraftingAndBags_defaultsToEmpty', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([{ name: 'Test Character', level: 80 }]))

    await expect(createGw2Client(fetchMock).getCharacters(VALID_API_KEY)).resolves.toMatchObject([
      { name: 'Test Character', level: 80, crafting: [], bags: [], equipment: [], build_tabs: [], equipment_tabs: [] }
    ])
  })

  it('test_getCharacters_fullResponse_parsesTabsBagsAndCore', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse([
        {
          name: 'Test Character',
          race: 'Sylvari',
          profession: 'Necromancer',
          level: 80,
          guild: 'guild-guid',
          age: 3600,
          deaths: 2,
          backstory: ['7-54'],
          bags: [{ id: 8932, size: 20, inventory: [null, { id: 1, count: 2, binding: 'Account' }] }],
          build_tabs: [{ tab: 1, is_active: true, build: { name: 'Raid', profession: 'Necromancer' } }],
          equipment_tabs: [{ tab: 1, name: '', is_active: true, equipment: [{ id: 5, slot: 'Coat' }] }]
        }
      ])
    )

    const [character] = await createGw2Client(fetchMock).getCharacters(VALID_API_KEY)

    expect(character).toMatchObject({ race: 'Sylvari', guild: 'guild-guid', deaths: 2, backstory: ['7-54'] })
    expect(character?.bags?.[0]?.inventory[1]).toMatchObject({ id: 1, count: 2, binding: 'Account', upgrades: [] })
    expect(character?.build_tabs[0]?.build.skills).toEqual({ heal: null, utilities: [], elite: null })
    expect(character?.equipment_tabs[0]?.equipment[0]).toMatchObject({ id: 5, slot: 'Coat', infusions: [] })
  })

  it('test_getCharacters_nullsInsteadOfAbsentFields_parse', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse([
        {
          name: 'Test Ranger',
          guild: null,
          title: null,
          crafting: null,
          equipment: [{ id: 1, slot: 'Coat', skin: null, stats: null, upgrades: null, dyes: [null, null, null, null] }],
          build_tabs: [
            {
              tab: 1,
              is_active: true,
              build: {
                name: null,
                profession: 'Ranger',
                specializations: [{ id: 5, traits: [1, null, 3] }, null, { id: null, traits: null }],
                skills: { heal: null, utilities: null, elite: null },
                aquatic_skills: null,
                legends: null,
                aquatic_legends: null,
                pets: { terrestrial: [59, null], aquatic: null }
              }
            }
          ]
        }
      ])
    )

    const [character] = await createGw2Client(fetchMock).getCharacters(VALID_API_KEY)

    expect(character).toMatchObject({ guild: null, title: null, crafting: [] })
    expect(character?.equipment[0]).toMatchObject({ id: 1, skin: undefined, stats: undefined, upgrades: [] })
    expect(character?.build_tabs[0]?.build).toMatchObject({
      name: '',
      specializations: [{ id: 5 }, { id: null, traits: [] }, { id: null, traits: [] }],
      skills: { heal: null, utilities: [], elite: null },
      legends: [],
      pets: { terrestrial: [59, null], aquatic: [] }
    })
  })

  it('test_getCharacters_malformedTabOrSlot_keepsTheRest', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse([
        {
          name: 'Test Character',
          bags: [{ id: 8932, size: 2, inventory: [{ id: 7, count: 3, upgrades: 'broken' }, { id: 'broken' }] }],
          build_tabs: [{ tab: 'broken' }, { tab: 2, build: { profession: 'Guardian' } }]
        }
      ])
    )

    const [character] = await createGw2Client(fetchMock).getCharacters(VALID_API_KEY)

    expect(character?.bags?.[0]?.inventory).toEqual([{ id: 7, count: 3, upgrades: [], infusions: [], dyes: [] }, null])
    expect(character?.build_tabs.map((tab) => tab.tab)).toEqual([2])
  })

  it('test_characterEndpoints_encodeNamesAndIds', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url) =>
      String(url).includes('/guild/') ? jsonResponse({ id: 'g/1', name: 'Guild', tag: 'TAG' }) : jsonResponse([])
    )
    const client = createGw2Client(fetchMock)

    await client.getCharacterQuests(VALID_API_KEY, 'Spirit Test')
    await client.getGuild('g/1')
    await client.getBackstoryAnswers(['7-54', '12-75'])
    await client.getBackstoryAnswers([])

    expect(fetchMock.mock.calls.map(([url]) => String(url).replace('https://api.guildwars2.com/v2', ''))).toEqual([
      '/characters/Spirit%20Test/quests',
      '/guild/g%2F1',
      '/backstory/answers?ids=7-54,12-75'
    ])
  })

  it('test_getBackstoryAnswers_allInvalid_returnsEmpty', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'all ids provided are invalid' }, 404))

    await expect(createGw2Client(fetchMock).getBackstoryAnswers(['0-0'])).resolves.toEqual([])
  })

  it('test_getProfessions_skillsByPalette_parsesPairs', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ id: 'Ranger', name: 'Ranger', code: 4, skills_by_palette: [[1, 12343]] }]))

    await expect(createGw2Client(fetchMock).getProfessions()).resolves.toMatchObject([
      { id: 'Ranger', code: 4, skills_by_palette: [[1, 12343]] }
    ])
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://api.guildwars2.com/v2/professions?ids=all')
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

  it('test_getLegendaryArmoryDefinitions_publicEndpoint_requestsAllWithoutKey', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([{ id: 30704, max_count: 2 }]))

    await expect(createGw2Client(fetchMock).getLegendaryArmoryDefinitions()).resolves.toEqual([
      { id: 30704, max_count: 2 }
    ])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/legendaryarmory?ids=all')
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getItemSummaries_keepsTypeAndGroupingDetails', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse([
        {
          id: 80384,
          name: 'Perseverance Helm',
          rarity: 'Legendary',
          type: 'Armor',
          details: { type: 'Helm', weight_class: 'Heavy', defense: 121 }
        }
      ])
    )

    await expect(createGw2Client(fetchMock).getItemSummaries([80384])).resolves.toEqual([
      { id: 80384, name: 'Perseverance Helm', type: 'Armor', details: { type: 'Helm', weight_class: 'Heavy' } }
    ])
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.guildwars2.com/v2/items?ids=80384')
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

  it('test_getPrices_onlyUntradableIds_returnsEmpty', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'all ids provided are invalid' }, 404))

    await expect(createGw2Client(fetchMock).getPrices([21047])).resolves.toEqual([])
  })

  it('test_getItems_manyIds_pagesBy200WithoutKey', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse([{ id: 1, name: 'Item' }]))
    const ids = Array.from({ length: 450 }, (_, index) => index + 1)

    const items = await createGw2Client(fetchMock).getItems(ids)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(items).toHaveLength(3)
    for (const [, init] of fetchMock.mock.calls) expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getItems_pagesFinishOutOfOrder_keepsPageOrderAndCapsConcurrency', async () => {
    let active = 0
    let peak = 0
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      active += 1
      peak = Math.max(peak, active)
      const firstId = Number(new URL(String(url)).searchParams.get('ids')?.split(',')[0])
      // Earlier pages answer slower, so completion order is the reverse of request order.
      await new Promise((resolve) => setTimeout(resolve, 20 - (firstId % 20)))
      active -= 1
      return jsonResponse([{ id: firstId, name: 'Item' }])
    })
    const ids = Array.from({ length: 200 * 10 }, (_, index) => index + 1)

    const items = await createGw2Client(fetchMock).getItems(ids)

    expect(items.map((item) => item.id)).toEqual(Array.from({ length: 10 }, (_, page) => page * 200 + 1))
    expect(peak).toBe(6)
  })

  it('test_getItems_pageOfUnknownIds_skipsThatPageOn404', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([{ id: 1, name: 'Item' }]))
      .mockResolvedValueOnce(jsonResponse({ text: 'all ids provided are invalid' }, 404))
    const ids = Array.from({ length: 201 }, (_, index) => index + 1)

    await expect(createGw2Client(fetchMock).getItems(ids)).resolves.toEqual([{ id: 1, name: 'Item' }])
  })

  it('test_getItems_otherError_throws', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'too many requests' }, 429))

    await expect(createGw2Client(fetchMock).getItems([1])).rejects.toMatchObject({ status: 429 })
  })

  it('test_getAccountAchievementsByIds_noneStarted_returnsEmptyOn404', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'all ids provided are invalid' }, 404))

    await expect(createGw2Client(fetchMock).getAccountAchievementsByIds(VALID_API_KEY, [1, 2])).resolves.toEqual([])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/account/achievements?ids=1,2')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAccountAchievementsByIds_otherError_throws', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'Invalid access token' }, 401))

    await expect(createGw2Client(fetchMock).getAccountAchievementsByIds(VALID_API_KEY, [1])).rejects.toMatchObject({
      status: 401
    })
  })

  it('test_getAchievementCategory_objectEntries_mapToIdsWithoutKey', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ id: 88, name: 'Daily Fractals', achievements: [{ id: 2362 }, 8037], tomorrow: [] }))

    await expect(createGw2Client(fetchMock).getAchievementCategory(88)).resolves.toEqual({
      id: 88,
      name: 'Daily Fractals',
      achievements: [2362, 8037]
    })

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/achievements/categories/88')
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getRaids_requestsAllWithoutKey', async () => {
    const raids = [
      { id: 'forsaken_thicket', wings: [{ id: 'spirit_vale', events: [{ id: 'vale_guardian', type: 'Boss' }] }] }
    ]
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(raids))

    await expect(createGw2Client(fetchMock).getRaids()).resolves.toEqual(raids)

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/raids?ids=all')
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getAccountWorldBosses_success_sendsKeyAndParsesIds', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(['shadow_behemoth']))

    await expect(createGw2Client(fetchMock).getAccountWorldBosses(VALID_API_KEY)).resolves.toEqual(['shadow_behemoth'])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/account/worldbosses')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAccountMapChests_success_sendsKeyAndParsesIds', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(['auric_basin_heros_choice_chest']))

    await expect(createGw2Client(fetchMock).getAccountMapChests(VALID_API_KEY)).resolves.toEqual([
      'auric_basin_heros_choice_chest'
    ])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/account/mapchests')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAccountRaids_success_sendsKeyAndParsesIds', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(['vale_guardian', 'spirit_woods']))

    await expect(createGw2Client(fetchMock).getAccountRaids(VALID_API_KEY)).resolves.toEqual([
      'vale_guardian',
      'spirit_woods'
    ])

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/account/raids')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAchievements_manyIds_pagesBy200AndDefaultsOptionalFields', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse([{ id: 1, name: 'Achievement' }]))
    const ids = Array.from({ length: 401 }, (_, index) => index + 1)

    const achievements = await createGw2Client(fetchMock).getAchievements(ids)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(String(fetchMock.mock.calls[2]?.[0])).toBe('https://api.guildwars2.com/v2/achievements?ids=401')
    expect(achievements[0]).toEqual({
      id: 1,
      name: 'Achievement',
      description: '',
      requirement: '',
      locked_text: '',
      flags: [],
      tiers: [],
      bits: [],
      rewards: []
    })
  })

  it('test_getAchievements_emptyBitAndMalformedEntry_keepsBitIndexAndDropsEntry', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse([
        { id: 1, name: 'Infuser', bits: [{ type: 'Item', id: 5 }, {}] },
        { id: 2, name: 42 }
      ])
    )

    const achievements = await createGw2Client(fetchMock).getAchievements([1, 2])

    expect(achievements.map((achievement) => achievement.id)).toEqual([1])
    expect(achievements[0]?.bits).toEqual([{ type: 'Item', id: 5 }, { type: '' }])
  })

  it('test_getAchievements_noIds_skipsRequest', async () => {
    const fetchMock = vi.fn<typeof fetch>()

    await expect(createGw2Client(fetchMock).getAchievements([])).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('test_achievementCatalogEndpoints_requestAllWithoutKey', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => jsonResponse([]))
    const client = createGw2Client(fetchMock)

    await Promise.all([client.getAchievementGroups(), client.getAchievementCategories(), client.getSkins([1]), client.getMinis([2])])

    expect(fetchMock.mock.calls.map(([url]) => String(url).replace('https://api.guildwars2.com/v2', ''))).toEqual([
      '/achievements/groups?ids=all',
      '/achievements/categories?ids=all',
      '/skins?ids=1',
      '/minis?ids=2'
    ])
    for (const [, init] of fetchMock.mock.calls) expect(new Headers(init?.headers).has('Authorization')).toBe(false)
  })

  it('test_getAchievementCategories_mixedEntries_mapToIds', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ id: 1, name: 'Slayer', order: 3, icon: 'https://render.guildwars2.com/x.png', achievements: [{ id: 5 }, 6] }]))

    await expect(createGw2Client(fetchMock).getAchievementCategories()).resolves.toEqual([
      { id: 1, name: 'Slayer', description: '', order: 3, icon: 'https://render.guildwars2.com/x.png', achievements: [5, 6] }
    ])
  })
})
