import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PERSONAL_STORY_SEASON_ID } from '@shared/story-journal.ts'
import { CharacterNotFoundError, createCharactersService } from '@main/characters/characters-service.ts'
import { createCharacterGameData } from '@main/characters/game-data.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Gw2Character, Specialization } from '@main/gw2/gw2-schemas.ts'
import { createFileItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import {
  VALID_API_KEY,
  buildBagSlot,
  buildEquipmentItem,
  buildGw2Character,
  buildGw2Client
} from '@main/test-fixtures.ts'

const COAT = 48079
const RUNE = 24836
const INFUSION = 49432
const BAG = 8932
const ECTO = 19721
const HEAL_SKILL = 7559
const CORE_SPEC = 53
const ELITE_SPEC = 76

const NECROMANCER: Gw2Character = buildGw2Character({
  name: 'Test Necro',
  race: 'Sylvari',
  profession: 'Necromancer',
  guild: 'guild-guid',
  age: 7200,
  deaths: 4,
  backstory: ['7-54'],
  bags: [{ id: BAG, size: 3, inventory: [buildBagSlot(ECTO, 5), null, null] }, null],
  equipment_tabs_unlocked: 2,
  equipment_tabs: [
    {
      tab: 1,
      name: 'Power',
      is_active: true,
      equipment: [
        buildEquipmentItem(COAT, { slot: 'Coat', skin: 10, upgrades: [RUNE], infusions: [INFUSION] }),
        buildEquipmentItem(COAT, { slot: 'HelmAquatic' })
      ]
    }
  ],
  build_tabs_unlocked: 1,
  build_tabs: [
    {
      tab: 1,
      is_active: true,
      build: {
        name: 'Raid',
        profession: 'Necromancer',
        specializations: [
          { id: CORE_SPEC, traits: [11, 22, 33] },
          { id: null, traits: [] },
          { id: ELITE_SPEC, traits: [null, null, null] }
        ],
        skills: { heal: HEAL_SKILL, utilities: [null, null, null], elite: null },
        aquatic_skills: { heal: HEAL_SKILL, utilities: [], elite: null },
        legends: [],
        aquatic_legends: []
      }
    }
  ]
})

const SPECIALIZATIONS: Specialization[] = [
  {
    id: CORE_SPEC,
    name: 'Curses',
    profession: 'Necromancer',
    elite: false,
    minor_traits: [1, 2, 3],
    major_traits: [10, 11, 12, 20, 21, 22, 30, 31, 33]
  },
  {
    id: ELITE_SPEC,
    name: 'Ritualist',
    profession: 'Necromancer',
    elite: true,
    profession_icon: 'ritualist.png',
    minor_traits: [],
    major_traits: []
  }
]

function buildClient(overrides: Partial<Gw2Client> = {}): Gw2Client {
  return buildGw2Client({
    getCharacters: vi.fn(async () => [NECROMANCER]),
    getProfessions: async () => [
      { id: 'Necromancer', name: 'Necromancer', code: 8, icon: 'necro.png', skills_by_palette: [[7559, HEAL_SKILL]] }
    ],
    getSpecializations: async (ids) => SPECIALIZATIONS.filter((spec) => ids.includes(spec.id)),
    getTraits: async (ids) => ids.map((id) => ({ id, name: `Trait ${id}`, description: '', tier: 1, slot: 'Major' })),
    getSkills: async (ids) => ids.map((id) => ({ id, name: 'Consume Conditions', icon: 'heal.png', description: '' })),
    getItemAttributeDetails: async (ids) =>
      ids.flatMap((id) => {
        if (id === COAT) {
          return [
            {
              id,
              name: "Zojja's Doublet",
              rarity: 'Ascended',
              type: 'Armor',
              details: { defense: 330, infix_upgrade: { id: 161, attributes: [{ attribute: 'Power', modifier: 141 }] } }
            }
          ]
        }
        if (id === INFUSION) {
          return [
            {
              id,
              name: '+5 Power Infusion',
              type: 'UpgradeComponent',
              details: { infix_upgrade: { attributes: [{ attribute: 'Power', modifier: 5 }] } }
            }
          ]
        }
        return id === RUNE ? [{ id, name: 'Superior Rune of the Scholar', type: 'UpgradeComponent' }] : []
      }),
    getItemStats: async (ids) => ids.map((id) => ({ id, name: "Berserker's" })),
    getSkins: async (ids) => ids.map((id) => ({ id, name: 'Test Skin', icon: 'skin.png' })),
    getItems: async (ids) => ids.map((id) => ({ id, name: id === BAG ? '20 Slot Bag' : 'Glob of Ectoplasm', rarity: 'Exotic' })),
    getBackstoryAnswers: async () => [
      { id: '7-54', title: 'Cycle of Night', description: '', journal: 'Sylvari awakened at night...', question: 7 }
    ],
    getBackstoryQuestions: async () => [{ id: 7, title: 'Cycle', order: 1 }],
    ...overrides
  })
}

describe('createCharactersService', () => {
  let directory: string
  let now: Date

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    now = new Date('2026-12-02T12:00:00Z')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  function buildService(gw2Client: Gw2Client) {
    const getApiKey = vi.fn(async () => VALID_API_KEY)
    const service = createCharactersService({
      gw2Client,
      getApiKey,
      gameData: createCharacterGameData({ gw2Client }),
      itemDetails: createFileItemDetailsRepository(join(directory, 'item-details.json')),
      now: () => now
    })
    return { service, getApiKey }
  }

  it('test_getOverview_summarizesCharacters', async () => {
    const { service } = buildService(buildClient())

    const overview = await service.getOverview('a')

    expect(overview.fetchedAt).toBe(now.toISOString())
    expect(overview.characters).toEqual([
      expect.objectContaining({
        name: 'Test Necro',
        professionIcon: 'necro.png',
        eliteSpecialization: { name: 'Ritualist', icon: 'ritualist.png' },
        guild: { name: 'Test Guild', tag: 'TEST' },
        playtimeSeconds: 7200,
        inventorySlots: { used: 1, total: 3 },
        bagSlots: { used: 1, total: 2 },
        equipmentTabsUnlocked: 2,
        buildTabsUnlocked: 1
      })
    ])
  })

  it('test_getOverview_withinTtl_servedFromCacheUnlessForced', async () => {
    const client = buildClient()
    const { service } = buildService(client)

    await service.getOverview('a')
    await service.getOverview('a')
    await service.getOverview('a', { force: true })

    expect(client.getCharacters).toHaveBeenCalledTimes(2)
  })

  it('test_getDetail_equipment_totalsTerrestrialGearAndNamesStats', async () => {
    const { service } = buildService(buildClient())

    const { equipmentTabs } = await service.getDetail('a', 'Test Necro')
    const [tab] = equipmentTabs

    expect(tab?.items[0]).toMatchObject({
      name: "Zojja's Doublet",
      slot: 'Coat',
      statsName: "Berserker's",
      skin: { id: 10, name: 'Test Skin', icon: 'skin.png' },
      upgrades: [{ itemId: RUNE, name: 'Superior Rune of the Scholar' }],
      infusions: [{ itemId: INFUSION, name: '+5 Power Infusion' }]
    })
    expect(tab?.attributes.attributes.Power).toBe(1146)
    expect(tab?.attributes.armor).toBe(1330)
    expect(tab?.attributes.health).toBe(19_212)
  })

  it('test_getDetail_build_resolvesTraitsSkillsAndChatLink', async () => {
    const { service } = buildService(buildClient())

    const { buildTabs } = await service.getDetail('a', 'Test Necro')
    const [build] = buildTabs

    expect(build?.specializations.map((spec) => spec.name)).toEqual(['Curses', 'Ritualist'])
    expect(build?.specializations[0]?.selectedTraitIds).toEqual([11, 22, 33])
    expect(build?.specializations[0]?.majorTraits).toHaveLength(9)
    expect(build?.skills.heal).toEqual({ id: HEAL_SKILL, name: 'Consume Conditions', icon: 'heal.png' })
    expect(build?.chatLink).toMatch(/^\[&DQg1/)
  })

  it('test_getDetail_bagsAndBiography_areResolved', async () => {
    const { service } = buildService(buildClient())

    const detail = await service.getDetail('a', 'Test Necro')

    expect(detail.bags[0]).toMatchObject({
      index: 0,
      bag: { itemId: BAG, name: '20 Slot Bag' },
      slots: [{ itemId: ECTO, name: 'Glob of Ectoplasm', count: 5 }, null, null]
    })
    expect(detail.bags[1]).toEqual({ index: 1, bag: null, slots: [] })
    expect(detail.biography).toEqual([
      { question: 'Cycle', answer: 'Cycle of Night', journal: 'Sylvari awakened at night...' }
    ])
  })

  it('test_getDetail_untemplatedTools_appearInEveryTab', async () => {
    const withTools: Gw2Character = {
      ...NECROMANCER,
      equipment: [buildEquipmentItem(COAT, { slot: 'Sickle' }), buildEquipmentItem(COAT, { slot: 'Coat', tabs: [1] })]
    }
    const { service } = buildService(buildClient({ getCharacters: async () => [withTools] }))

    const { equipmentTabs } = await service.getDetail('a', 'Test Necro')

    expect(equipmentTabs[0]?.items.map((item) => item.slot)).toEqual(['Coat', 'HelmAquatic', 'Sickle'])
  })

  it('test_getDetail_withoutBuildsScope_fallsBackToEquippedItems', async () => {
    const plain = buildGw2Character({ name: 'Plain', equipment: [buildEquipmentItem(COAT, { slot: 'Coat' })] })
    const { service } = buildService(buildClient({ getCharacters: async () => [plain] }))

    const detail = await service.getDetail('a', 'Plain')

    expect(detail.buildTabs).toEqual([])
    expect(detail.equipmentTabs).toHaveLength(1)
    expect(detail.equipmentTabs[0]).toMatchObject({ tab: 1, name: 'Equipped', isActive: true })
  })

  it('test_getDetail_unknownCharacter_throwsNotFound', async () => {
    const { service } = buildService(buildClient())

    await expect(service.getDetail('a', 'Nobody')).rejects.toBeInstanceOf(CharacterNotFoundError)
  })

  it('test_getStoryJournal_groupsCompletedQuests', async () => {
    const getCharacterQuests = vi.fn(async () => [100])
    const { service } = buildService(
      buildClient({
        getCharacterQuests,
        getStorySeasons: async () => [{ id: PERSONAL_STORY_SEASON_ID, name: 'My Story', order: 1, stories: [10] }],
        getStories: async () => [
          { id: 10, season: PERSONAL_STORY_SEASON_ID, name: 'My Story', timeline: '1325 AE', level: 1, order: 0, flags: [] }
        ],
        getQuests: async () => [{ id: 100, name: 'Awakening', level: 1, story: 10 }]
      })
    )

    const journal = await service.getStoryJournal('a', 'Test Necro')

    expect(getCharacterQuests).toHaveBeenCalledWith(VALID_API_KEY, 'Test Necro')
    expect(journal.seasons).toEqual([
      {
        id: PERSONAL_STORY_SEASON_ID,
        name: 'My Story',
        stories: [
          { id: 10, name: 'My Story', timeline: '1325 AE', quests: [{ id: 100, name: 'Awakening', isCompleted: true }] }
        ]
      }
    ])
  })

  it('test_getStoryJournal_missingProgressionScope_explainsPermission', async () => {
    const { service } = buildService(
      buildClient({
        getCharacterQuests: async () => {
          throw new Gw2ApiError('requires scope progression', 403)
        }
      })
    )

    await expect(service.getStoryJournal('a', 'Test Necro')).rejects.toMatchObject({
      status: null,
      message: expect.stringContaining('progression')
    })
  })

  it('test_getStoryJournal_otherApiErrors_arePassedThrough', async () => {
    const { service } = buildService(
      buildClient({
        getCharacterQuests: async () => {
          throw new Gw2ApiError('Invalid access token', 401)
        }
      })
    )

    await expect(service.getStoryJournal('a', 'Test Necro')).rejects.toMatchObject({ status: 401 })
  })

  it('test_clear_dropsCachedCharacters', async () => {
    const client = buildClient()
    const { service } = buildService(client)

    await service.getOverview('a')
    service.clear('a')
    await service.getOverview('a')

    expect(client.getCharacters).toHaveBeenCalledTimes(2)
  })
})
