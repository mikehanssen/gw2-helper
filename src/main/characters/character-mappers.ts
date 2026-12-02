import type { BiographyChoice, CharacterBag, CharacterSummary, ItemRef } from '@shared/characters.ts'
import type { BackstoryAnswer, BackstoryQuestion, Gw2Character, Guild, Profession, Specialization } from '@main/gw2/gw2-schemas.ts'
import type { CachedItemDetails } from '@main/inventory/item-details-repository.ts'

export interface SummaryLookups {
  professions: ReadonlyMap<string, Profession>
  specializations: ReadonlyMap<number, Specialization>
  guilds: ReadonlyMap<string, Guild>
}

export function toItemRef(itemId: number, details: Readonly<Partial<CachedItemDetails>> | undefined): ItemRef {
  return {
    itemId,
    name: details?.name ?? `Unknown item #${itemId}`,
    icon: details?.icon ?? null,
    rarity: details?.rarity ?? null
  }
}

function activeBuildTab(character: Readonly<Gw2Character>): Gw2Character['build_tabs'][number] | undefined {
  return character.build_tabs.find((tab) => tab.is_active) ?? character.build_tabs[0]
}

/** The third trait line is the only one that can hold an elite specialization. */
export function activeSpecializationIds(character: Readonly<Gw2Character>): number[] {
  return (activeBuildTab(character)?.build.specializations ?? []).flatMap((line) => (line.id === null ? [] : [line.id]))
}

function eliteSpecialization(
  character: Readonly<Gw2Character>,
  specializations: ReadonlyMap<number, Specialization>
): CharacterSummary['eliteSpecialization'] {
  const elite = activeSpecializationIds(character)
    .map((id) => specializations.get(id))
    .find((specialization) => specialization?.elite)
  return elite ? { name: elite.name, icon: elite.profession_icon ?? elite.icon ?? null } : null
}

function bagsOf(character: Readonly<Gw2Character>): NonNullable<Gw2Character['bags']> {
  return character.bags ?? []
}

export function toCharacterSummary(character: Readonly<Gw2Character>, lookups: Readonly<SummaryLookups>): CharacterSummary {
  const bags = bagsOf(character)
  const filledBags = bags.flatMap((bag) => (bag ? [bag] : []))
  const guild = character.guild ? lookups.guilds.get(character.guild) : undefined
  return {
    name: character.name,
    race: character.race,
    gender: character.gender,
    profession: character.profession,
    professionIcon: lookups.professions.get(character.profession)?.icon ?? null,
    eliteSpecialization: eliteSpecialization(character, lookups.specializations),
    level: character.level,
    guild: guild ? { name: guild.name, tag: guild.tag } : null,
    playtimeSeconds: character.age,
    created: character.created,
    lastModified: character.last_modified,
    deaths: character.deaths,
    crafting: character.crafting.map((entry) => ({
      discipline: entry.discipline,
      rating: entry.rating,
      isActive: entry.active
    })),
    inventorySlots: {
      used: filledBags.reduce((sum, bag) => sum + bag.inventory.filter((slot) => slot !== null).length, 0),
      total: filledBags.reduce((sum, bag) => sum + (bag.size || bag.inventory.length), 0)
    },
    bagSlots: { used: filledBags.length, total: bags.length },
    equipmentTabsUnlocked: character.equipment_tabs_unlocked,
    buildTabsUnlocked: character.build_tabs_unlocked
  }
}

/** Every item ID in the bag bar and its contents, for one batched details lookup. */
export function bagItemIds(character: Readonly<Gw2Character>): number[] {
  const ids = bagsOf(character).flatMap((bag) =>
    bag ? [bag.id, ...bag.inventory.flatMap((slot) => (slot ? [slot.id] : []))] : []
  )
  return [...new Set(ids.filter((id) => id > 0))]
}

export function toCharacterBags(
  character: Readonly<Gw2Character>,
  details: ReadonlyMap<number, CachedItemDetails>
): CharacterBag[] {
  return bagsOf(character).map((bag, index) => ({
    index,
    bag: bag && bag.id > 0 ? toItemRef(bag.id, details.get(bag.id)) : null,
    slots: bag
      ? bag.inventory.map((slot) => (slot ? { ...toItemRef(slot.id, details.get(slot.id)), count: slot.count } : null))
      : []
  }))
}

/** Biography answers in question order; answers whose definitions are missing are skipped. */
export function toBiography(
  answerIds: readonly string[],
  answers: ReadonlyMap<string, BackstoryAnswer>,
  questions: ReadonlyMap<number, BackstoryQuestion>
): BiographyChoice[] {
  return answerIds
    .flatMap((id) => {
      const answer = answers.get(id)
      if (!answer) return []
      const question = questions.get(answer.question)
      return [{ order: question?.order ?? Number.MAX_SAFE_INTEGER, question: question?.title ?? '', answer }]
    })
    .sort((a, b) => a.order - b.order)
    .map(({ question, answer }) => ({ question, answer: answer.title, journal: answer.journal || answer.description }))
}
