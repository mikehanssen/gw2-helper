import { describe, expect, it, vi } from 'vitest'
import { createLegendaryArmoryService } from '@main/legendary-armory/legendary-armory-service.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { ItemSummary } from '@main/gw2/gw2-schemas.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const BOOTS = 80252
const HELM = 80384
const TWILIGHT = 30704
const SUNRISE = 30703
const RUNE = 91536
const COALESCENCE = 81908

const SUMMARIES: ItemSummary[] = [
  { id: BOOTS, name: 'Perseverance Boots', type: 'Armor', details: { type: 'Boots', weight_class: 'Heavy' } },
  { id: HELM, name: 'Perseverance Helm', icon: 'https://render.guildwars2.com/helm.png', type: 'Armor', details: { type: 'Helm', weight_class: 'Heavy' } },
  { id: TWILIGHT, name: 'Twilight', type: 'Weapon', details: { type: 'Greatsword' } },
  { id: SUNRISE, name: 'Sunrise', type: 'Weapon', details: { type: 'Greatsword' } },
  { id: RUNE, name: 'Legendary Rune of the Scholar', type: 'UpgradeComponent', details: { type: 'Rune' } }
]

function buildClient(overrides: Partial<Gw2Client> = {}): Gw2Client {
  return buildGw2Client({
    getLegendaryArmory: async () => [
      { id: TWILIGHT, count: 2 },
      { id: BOOTS, count: 1 }
    ],
    getLegendaryArmoryDefinitions: vi.fn(async () => [
      { id: BOOTS, max_count: 1 },
      { id: TWILIGHT, max_count: 2 },
      { id: RUNE, max_count: 6 },
      { id: HELM, max_count: 1 },
      { id: SUNRISE, max_count: 2 }
    ]),
    getItemSummaries: vi.fn(async (ids: readonly number[]) => SUMMARIES.filter((summary) => ids.includes(summary.id))),
    ...overrides
  })
}

function buildService(gw2Client: Gw2Client) {
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  return { service: createLegendaryArmoryService({ gw2Client, getApiKey, now: () => NOW }), getApiKey }
}

describe('createLegendaryArmoryService', () => {
  it('test_getArmory_groupsByCategoryInPanelOrder', async () => {
    const { service, getApiKey } = buildService(buildClient())

    const armory = await service.getArmory('a')

    expect(getApiKey).toHaveBeenCalledWith('a')
    expect(armory.fetchedAt).toBe(NOW.toISOString())
    expect(armory.categories.map((category) => category.id)).toEqual(['heavy-armor', 'weapons', 'runes'])
  })

  it('test_getArmory_armorBySlotOthersByName', async () => {
    const { service } = buildService(buildClient())

    const [armor, weapons] = (await service.getArmory('a')).categories

    expect(armor?.items.map((item) => item.itemId)).toEqual([HELM, BOOTS])
    expect(weapons?.items.map((item) => item.itemId)).toEqual([SUNRISE, TWILIGHT])
  })

  it('test_getArmory_lockedItems_haveZeroCount', async () => {
    const { service } = buildService(buildClient())

    const armor = (await service.getArmory('a')).categories[0]

    expect(armor?.items).toEqual([
      { itemId: HELM, name: 'Perseverance Helm', icon: 'https://render.guildwars2.com/helm.png', count: 0, maxCount: 1 },
      { itemId: BOOTS, name: 'Perseverance Boots', icon: null, count: 1, maxCount: 1 }
    ])
  })

  it('test_getArmory_undescribedAccountItem_isListedUnderOther', async () => {
    const { service } = buildService(
      buildClient({ getLegendaryArmory: async () => [{ id: COALESCENCE, count: 2 }] })
    )

    const other = (await service.getArmory('a')).categories.at(-1)

    expect(other).toEqual({
      id: 'other',
      name: 'Other',
      items: [{ itemId: COALESCENCE, name: `Unknown item #${COALESCENCE}`, icon: null, count: 2, maxCount: 2 }]
    })
  })

  it('test_getArmory_catalog_isFetchedOncePerLaunch', async () => {
    const client = buildClient()
    const { service } = buildService(client)

    await service.getArmory('a')
    await service.getArmory('b')

    expect(client.getLegendaryArmoryDefinitions).toHaveBeenCalledTimes(1)
  })

  it('test_getArmory_catalogFailure_isRetriedNextTime', async () => {
    const getLegendaryArmoryDefinitions = vi
      .fn<Gw2Client['getLegendaryArmoryDefinitions']>()
      .mockRejectedValueOnce(new Error('armory down'))
      .mockResolvedValue([{ id: TWILIGHT, max_count: 2 }])
    const { service } = buildService(buildClient({ getLegendaryArmoryDefinitions }))

    await expect(service.getArmory('a')).rejects.toThrow('armory down')
    await expect(service.getArmory('a')).resolves.toMatchObject({ categories: [{ id: 'heavy-armor' }, { id: 'weapons' }] })
    expect(getLegendaryArmoryDefinitions).toHaveBeenCalledTimes(2)
  })
})
