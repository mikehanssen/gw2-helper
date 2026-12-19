import type { CharacterDetail, CharacterOverview, CharacterSummary, StoryJournal } from '@shared/characters.ts'
import { buildStoryJournal } from '@shared/story-journal.ts'
import { buildSkillIds, buildSpecializationIds, buildTraitIds, toBuildTab } from '@main/characters/build-mapper.ts'
import { activeSpecializationIds, bagItemIds, toBiography, toCharacterBags, toCharacterSummary } from '@main/characters/character-mappers.ts'
import { equipmentIds, rawEquipmentTabs, statIds, toEquipmentTab } from '@main/characters/equipment-mapper.ts'
import type { CharacterGameData } from '@main/characters/game-data.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Gw2Character } from '@main/gw2/gw2-schemas.ts'
import type { ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import { ACCOUNT_DATA_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_CHARACTERS_TTL_MS = ACCOUNT_DATA_TTL_MS
const MISSING_PROGRESSION_MESSAGE = 'The Story Journal needs an API key with the "progression" permission.'
const SCOPE_REJECTED_STATUSES: readonly number[] = [401, 403]

/** A key without `progression` is otherwise reported as rejected outright, which sends users chasing the wrong fix. */
async function withScopeMessage<T>(request: Promise<T>): Promise<T> {
  try {
    return await request
  } catch (error) {
    const isScopeError =
      error instanceof Gw2ApiError &&
      error.status !== null &&
      SCOPE_REJECTED_STATUSES.includes(error.status) &&
      /scope/i.test(error.message)
    throw isScopeError ? new Gw2ApiError(MISSING_PROGRESSION_MESSAGE, null) : error
  }
}

type CacheOptions = Readonly<{ force?: boolean }>

export class CharacterNotFoundError extends Error {
  constructor(characterName: string) {
    super(`Character "${characterName}" was not found on this account.`)
    this.name = 'CharacterNotFoundError'
  }
}

export interface CharactersService {
  /** Every character with overview statistics; cached for 5 minutes unless `force`. */
  getOverview: (accountId: string, options?: CacheOptions) => Promise<CharacterOverview>
  /** Equipment, builds, bags and biography of one character, from the same cached character list. */
  getDetail: (accountId: string, characterName: string, options?: CacheOptions) => Promise<CharacterDetail>
  /** Story Journal progress; needs the `progression` scope. Cached for 5 minutes unless `force`. */
  getStoryJournal: (accountId: string, characterName: string, options?: CacheOptions) => Promise<StoryJournal>
  clear: (accountId: string) => void
}

interface CharactersServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  gameData: CharacterGameData
  itemDetails: ItemDetailsRepository
  charactersTtlMs?: number
  now?: () => Date
}

interface Cached<T> {
  value: T
  fetchedAt: Date
  expiresAt: number
}

export function createCharactersService({
  gw2Client,
  getApiKey,
  gameData,
  itemDetails,
  charactersTtlMs = DEFAULT_CHARACTERS_TTL_MS,
  now = () => new Date()
}: Readonly<CharactersServiceDeps>): CharactersService {
  const resolveItemDetails = createItemDetailsResolver(gw2Client, itemDetails)
  const characterLists = new Map<string, Cached<Gw2Character[]>>()
  const questLists = new Map<string, Cached<number[]>>()

  async function cached<T>(
    cache: Map<string, Cached<T>>,
    key: string,
    options: CacheOptions,
    load: () => Promise<T>
  ): Promise<Cached<T>> {
    const hit = cache.get(key)
    if (!options.force && hit && hit.expiresAt > now().getTime()) return hit
    const value = await load()
    const fetchedAt = now()
    const entry = { value, fetchedAt, expiresAt: fetchedAt.getTime() + charactersTtlMs }
    cache.set(key, entry)
    return entry
  }

  function loadCharacters(accountId: string, options: CacheOptions): Promise<Cached<Gw2Character[]>> {
    return cached(characterLists, accountId, options, async () => gw2Client.getCharacters(await getApiKey(accountId)))
  }

  async function findCharacter(accountId: string, characterName: string, options: CacheOptions) {
    const list = await loadCharacters(accountId, options)
    const character = list.value.find((entry) => entry.name === characterName)
    if (!character) throw new CharacterNotFoundError(characterName)
    return { character, fetchedAt: list.fetchedAt }
  }

  async function summarize(characters: readonly Gw2Character[]): Promise<CharacterSummary[]> {
    const guildIds = characters.flatMap((character) => (character.guild ? [character.guild] : []))
    const [professions, specializations, guilds] = await Promise.all([
      gameData.professions(),
      gameData.specializations(characters.flatMap(activeSpecializationIds)),
      gameData.guilds(guildIds)
    ])
    const professionsById = new Map(professions.map((profession) => [profession.id, profession]))
    return characters.map((character) =>
      toCharacterSummary(character, { professions: professionsById, specializations, guilds })
    )
  }

  async function equipmentOf(character: Readonly<Gw2Character>) {
    const tabs = rawEquipmentTabs(character)
    const { itemIds, skinIds } = equipmentIds(tabs)
    const [items, skins] = await Promise.all([gameData.itemAttributeDetails(itemIds), gameData.skins(skinIds)])
    const itemStats = await gameData.itemStats(statIds(tabs, items))
    return tabs.map((tab) => toEquipmentTab(tab, character.profession, { items, skins, itemStats }))
  }

  async function buildsOf(character: Readonly<Gw2Character>) {
    const [professions, specializations, skills] = await Promise.all([
      gameData.professions(),
      gameData.specializations(buildSpecializationIds(character)),
      gameData.skills(buildSkillIds(character))
    ])
    const traits = await gameData.traits(buildTraitIds(specializations.values()))
    const profession = professions.find((entry) => entry.id === character.profession)
    return character.build_tabs.map((tab) => toBuildTab(tab, { profession, specializations, traits, skills }))
  }

  async function biographyOf(character: Readonly<Gw2Character>) {
    const answers = await gameData.backstoryAnswers(character.backstory)
    const questions = await gameData.backstoryQuestions([...answers.values()].map((answer) => answer.question))
    return toBiography(character.backstory, answers, questions)
  }

  return {
    getOverview: async (accountId, options = {}) => {
      const list = await loadCharacters(accountId, options)
      return { fetchedAt: list.fetchedAt.toISOString(), characters: await summarize(list.value) }
    },

    getDetail: async (accountId, characterName, options = {}) => {
      const { character, fetchedAt } = await findCharacter(accountId, characterName, options)
      const [[summary], equipmentTabs, buildTabs, bagDetails, biography] = await Promise.all([
        summarize([character]),
        equipmentOf(character),
        buildsOf(character),
        resolveItemDetails(bagItemIds(character)),
        biographyOf(character)
      ])
      if (!summary) throw new CharacterNotFoundError(characterName)
      return {
        fetchedAt: fetchedAt.toISOString(),
        summary,
        equipmentTabs,
        buildTabs,
        bags: toCharacterBags(character, bagDetails),
        biography
      }
    },

    getStoryJournal: async (accountId, characterName, options = {}) => {
      const { character } = await findCharacter(accountId, characterName, options)
      const [quests, seasons, stories, questDefinitions] = await Promise.all([
        cached(questLists, `${accountId}\n${characterName}`, options, async () =>
          withScopeMessage(gw2Client.getCharacterQuests(await getApiKey(accountId), characterName))
        ),
        gameData.storySeasons(),
        gameData.stories(),
        gameData.quests()
      ])
      return {
        fetchedAt: quests.fetchedAt.toISOString(),
        seasons: buildStoryJournal({
          seasons,
          stories,
          quests: questDefinitions,
          completedQuestIds: quests.value,
          race: character.race
        })
      }
    },

    clear: (accountId) => {
      characterLists.delete(accountId)
      for (const key of questLists.keys()) {
        if (key.startsWith(`${accountId}\n`)) questLists.delete(key)
      }
    }
  }
}
