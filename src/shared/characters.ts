import type { z } from 'zod'
import type { GearAttributes } from '@shared/character-attributes.ts'
import type { itemRefSchema } from '@shared/schemas.ts'
import { MS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '@shared/time.ts'

/** Sections of the character detail page, in navigation order. */
export const CHARACTER_SECTIONS = ['equipment', 'build', 'inventory', 'story', 'map-completion'] as const
export type CharacterSection = (typeof CHARACTER_SECTIONS)[number]

export const CHARACTER_SORT_KEYS = ['playtime', 'level', 'name', 'last-login', 'age', 'deaths'] as const
export type CharacterSortKey = (typeof CHARACTER_SORT_KEYS)[number]

/** Item name, icon and rarity as shown on a tile. */
export type ItemRef = z.infer<typeof itemRefSchema>

export interface NamedIconRef {
  id: number
  name: string
  icon: string | null
}

export interface CraftingDiscipline {
  discipline: string
  rating: number
  isActive: boolean
}

export interface SlotUsage {
  used: number
  total: number
}

export interface CharacterSummary {
  name: string
  race: string
  gender: string
  profession: string
  professionIcon: string | null
  /** Elite specialization of the active build, if any. */
  eliteSpecialization: { name: string; icon: string | null } | null
  level: number
  guild: { name: string; tag: string } | null
  /** Seconds played. */
  playtimeSeconds: number
  created: string
  lastModified: string
  deaths: number
  crafting: CraftingDiscipline[]
  inventorySlots: SlotUsage
  /** Filled bag slots out of the bag slots the character has unlocked. */
  bagSlots: SlotUsage
  equipmentTabsUnlocked: number
  buildTabsUnlocked: number
}

export interface CharacterOverview {
  fetchedAt: string
  characters: CharacterSummary[]
}

export interface EquippedItem extends ItemRef {
  slot: string
  skin: NamedIconRef | null
  /** Name of the selected or fixed stat combination, e.g. "Berserker's". */
  statsName: string | null
  upgrades: ItemRef[]
  infusions: ItemRef[]
}

export interface EquipmentTab {
  tab: number
  name: string
  isActive: boolean
  items: EquippedItem[]
  attributes: GearAttributes
}

export interface TraitRef extends NamedIconRef {
  description: string
}

export interface BuildSpecialization {
  id: number
  name: string
  icon: string | null
  background: string | null
  isElite: boolean
  minorTraits: TraitRef[]
  /** Nine traits, three per tier; `selectedTraitIds` marks the chosen ones. */
  majorTraits: TraitRef[]
  selectedTraitIds: number[]
}

export interface BuildSkills {
  heal: NamedIconRef | null
  utilities: (NamedIconRef | null)[]
  elite: NamedIconRef | null
}

export interface BuildTab {
  tab: number
  name: string
  isActive: boolean
  specializations: BuildSpecialization[]
  skills: BuildSkills
  /** In-game build template chat code; null when the profession's palette is unknown. */
  chatLink: string | null
}

export interface BagSlotItem extends ItemRef {
  count: number
}

export interface CharacterBag {
  /** 0-based position in the bag bar. */
  index: number
  bag: ItemRef | null
  slots: (BagSlotItem | null)[]
}

export interface BiographyChoice {
  question: string
  answer: string
  journal: string
}

export interface CharacterDetail {
  fetchedAt: string
  summary: CharacterSummary
  equipmentTabs: EquipmentTab[]
  buildTabs: BuildTab[]
  bags: CharacterBag[]
  biography: BiographyChoice[]
}

export interface StoryQuest {
  id: number
  name: string
  isCompleted: boolean
}

export interface StoryEntry {
  id: number
  name: string
  timeline: string
  quests: StoryQuest[]
}

export interface StorySeasonEntry {
  id: string
  name: string
  stories: StoryEntry[]
}

export interface StoryJournal {
  fetchedAt: string
  seasons: StorySeasonEntry[]
}

/** "1,798 hours 10 minutes" */
export function formatPlaytime(seconds: number): string {
  const hours = Math.floor(seconds / SECONDS_PER_HOUR)
  const minutes = Math.floor((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE)
  return `${hours.toLocaleString()} ${hours === 1 ? 'hour' : 'hours'} ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

/** Calendar-agnostic lengths, good enough for "about 14 years 3 months" style labels. */
const TIME_UNITS: readonly { name: string; ms: number }[] = [
  { name: 'year', ms: 365 * MS_PER_DAY },
  { name: 'month', ms: 30 * MS_PER_DAY },
  { name: 'week', ms: 7 * MS_PER_DAY },
  { name: 'day', ms: MS_PER_DAY },
  { name: 'hour', ms: SECONDS_PER_HOUR * 1000 },
  { name: 'minute', ms: SECONDS_PER_MINUTE * 1000 }
]
const MAX_TIME_SPAN_PARTS = 2

/** The two largest units of a duration: "14 years 3 months", "2 days 21 hours"; under a minute is "less than a minute". */
export function formatTimeSpan(ms: number): string {
  let remaining = Math.abs(ms)
  const parts: string[] = []
  for (const unit of TIME_UNITS) {
    if (parts.length === MAX_TIME_SPAN_PARTS) break
    const amount = Math.floor(remaining / unit.ms)
    // Once the leading unit is found, a zero in the next unit still ends the label ("1 year", not "1 year 2 weeks").
    if (amount === 0 && parts.length > 0) break
    if (amount === 0) continue
    parts.push(`${amount} ${unit.name}${amount === 1 ? '' : 's'}`)
    remaining -= amount * unit.ms
  }
  return parts.length > 0 ? parts.join(' ') : 'less than a minute'
}

/** Average seconds played per day since the character was created; 0 for invalid dates. */
export function playtimePerDay(playtimeSeconds: number, created: string, now: Date): number {
  const days = (now.getTime() - new Date(created).getTime()) / MS_PER_DAY
  return Number.isFinite(days) && days > 0 ? playtimeSeconds / days : 0
}

export function deathsPerHour(deaths: number, playtimeSeconds: number): number {
  return playtimeSeconds > 0 ? deaths / (playtimeSeconds / SECONDS_PER_HOUR) : 0
}

/** The next anniversary of `created` strictly after `now`; null for invalid dates. */
export function nextBirthday(created: string, now: Date): Date | null {
  const createdAt = new Date(created)
  if (Number.isNaN(createdAt.getTime())) return null
  const candidate = new Date(createdAt)
  candidate.setUTCFullYear(now.getUTCFullYear())
  if (candidate.getTime() <= now.getTime()) candidate.setUTCFullYear(now.getUTCFullYear() + 1)
  return candidate
}

/** Elite specialization name when the active build has one, otherwise the profession. */
export function displayProfession(character: Readonly<CharacterSummary>): string {
  return character.eliteSpecialization?.name ?? character.profession
}

function timeOf(iso: string): number {
  const time = new Date(iso).getTime()
  return Number.isNaN(time) ? 0 : time
}

const COMPARATORS: Readonly<Record<CharacterSortKey, (a: CharacterSummary, b: CharacterSummary) => number>> = {
  playtime: (a, b) => b.playtimeSeconds - a.playtimeSeconds,
  level: (a, b) => b.level - a.level,
  name: (a, b) => a.name.localeCompare(b.name),
  'last-login': (a, b) => timeOf(b.lastModified) - timeOf(a.lastModified),
  age: (a, b) => timeOf(a.created) - timeOf(b.created),
  deaths: (a, b) => b.deaths - a.deaths
}

/** Sorted copy; ties fall back to name so the order is stable across refreshes. */
export function sortCharacters(
  characters: readonly CharacterSummary[],
  key: CharacterSortKey,
  isReversed = false
): CharacterSummary[] {
  const direction = isReversed ? -1 : 1
  return [...characters].sort((a, b) => direction * COMPARATORS[key](a, b) || a.name.localeCompare(b.name))
}

/** `null` keeps every profession. */
export function filterByProfession(
  characters: readonly CharacterSummary[],
  profession: string | null
): CharacterSummary[] {
  return profession === null ? [...characters] : characters.filter((character) => character.profession === profession)
}

export function professionsOf(characters: readonly CharacterSummary[]): string[] {
  return [...new Set(characters.map((character) => character.profession))].sort((a, b) => a.localeCompare(b))
}
