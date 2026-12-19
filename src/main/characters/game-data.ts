import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type {
  BackstoryAnswer,
  BackstoryQuestion,
  Guild,
  ItemAttributeDetails,
  ItemStatDefinition,
  NamedIcon,
  Profession,
  Quest,
  Skill,
  Specialization,
  Story,
  StorySeason,
  Trait
} from '@main/gw2/gw2-schemas.ts'
import { GAME_DEFINITIONS_TTL_MS } from '@main/cache/ttl-presets.ts'

const DEFAULT_DEFINITIONS_TTL_MS = GAME_DEFINITIONS_TTL_MS

export type IdLookup<K, V> = (ids: readonly K[]) => Promise<Map<K, V>>

/** Public game definitions the Characters tab needs, cached in memory for the app session. */
export interface CharacterGameData {
  professions: () => Promise<Profession[]>
  storySeasons: () => Promise<StorySeason[]>
  stories: () => Promise<Story[]>
  quests: () => Promise<Quest[]>
  specializations: IdLookup<number, Specialization>
  traits: IdLookup<number, Trait>
  skills: IdLookup<number, Skill>
  skins: IdLookup<number, NamedIcon>
  itemAttributeDetails: IdLookup<number, ItemAttributeDetails>
  itemStats: IdLookup<number, ItemStatDefinition>
  backstoryAnswers: IdLookup<string, BackstoryAnswer>
  backstoryQuestions: IdLookup<number, BackstoryQuestion>
  /** Guilds that fail to load are left out rather than failing the whole overview. */
  guilds: IdLookup<string, Guild>
}

interface GameDataDeps {
  gw2Client: Gw2Client
  definitionsTtlMs?: number
  now?: () => Date
}

/** Remembers every definition it has fetched and only asks the API for IDs it has never seen. */
export function createIdLookup<K, V>(fetchMany: (ids: K[]) => Promise<V[]>, keyOf: (value: V) => K): IdLookup<K, V> {
  const known = new Map<K, V>()
  return async (ids) => {
    const missing = [...new Set(ids)].filter((id) => !known.has(id))
    if (missing.length > 0) {
      for (const value of await fetchMany(missing)) known.set(keyOf(value), value)
    }
    return new Map(
      ids.flatMap((id) => {
        const value = known.get(id)
        return value === undefined ? [] : [[id, value] as const]
      })
    )
  }
}

/** Shares one in-flight request between callers and forgets a failed one so the next call retries. */
function createExpiringValue<T>(load: () => Promise<T>, ttlMs: number, now: () => Date): () => Promise<T> {
  let cached: { promise: Promise<T>; expiresAt: number } | null = null
  return () => {
    if (cached && cached.expiresAt > now().getTime()) return cached.promise
    const promise = load()
    const entry = { promise, expiresAt: now().getTime() + ttlMs }
    cached = entry
    promise.catch(() => {
      if (cached === entry) cached = null
    })
    return promise
  }
}

async function fetchGuilds(gw2Client: Gw2Client, ids: readonly string[]): Promise<Guild[]> {
  const results = await Promise.allSettled(ids.map((id) => gw2Client.getGuild(id)))
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
}

export function createCharacterGameData({
  gw2Client,
  definitionsTtlMs = DEFAULT_DEFINITIONS_TTL_MS,
  now = () => new Date()
}: Readonly<GameDataDeps>): CharacterGameData {
  const byId = <T extends { id: number }>(value: T): number => value.id

  return {
    professions: createExpiringValue(() => gw2Client.getProfessions(), definitionsTtlMs, now),
    storySeasons: createExpiringValue(() => gw2Client.getStorySeasons(), definitionsTtlMs, now),
    stories: createExpiringValue(() => gw2Client.getStories(), definitionsTtlMs, now),
    quests: createExpiringValue(() => gw2Client.getQuests(), definitionsTtlMs, now),
    specializations: createIdLookup((ids) => gw2Client.getSpecializations(ids), byId),
    traits: createIdLookup((ids) => gw2Client.getTraits(ids), byId),
    skills: createIdLookup((ids) => gw2Client.getSkills(ids), byId),
    skins: createIdLookup((ids) => gw2Client.getSkins(ids), byId),
    itemAttributeDetails: createIdLookup((ids) => gw2Client.getItemAttributeDetails(ids), byId),
    itemStats: createIdLookup((ids) => gw2Client.getItemStats(ids), byId),
    backstoryAnswers: createIdLookup((ids) => gw2Client.getBackstoryAnswers(ids), (answer) => answer.id),
    backstoryQuestions: createIdLookup((ids) => gw2Client.getBackstoryQuestions(ids), byId),
    guilds: createIdLookup((ids) => fetchGuilds(gw2Client, ids), (guild) => guild.id)
  }
}
