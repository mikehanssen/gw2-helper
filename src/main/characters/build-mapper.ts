import { encodeBuildChatLink, legendCode, traitChoices } from '@shared/build-chat-link.ts'
import type { PaletteSkills } from '@shared/build-chat-link.ts'
import type { BuildSkills, BuildSpecialization, BuildTab, NamedIconRef, TraitRef } from '@shared/characters.ts'
import type { Gw2BuildTab, Gw2Character, Profession, Skill, Specialization, Trait } from '@main/gw2/gw2-schemas.ts'

export interface BuildLookups {
  profession: Profession | undefined
  specializations: ReadonlyMap<number, Specialization>
  traits: ReadonlyMap<number, Trait>
  skills: ReadonlyMap<number, Skill>
}

type RawSkills = Gw2BuildTab['build']['skills']

function skillIdsOf(skills: Readonly<RawSkills>): number[] {
  return [skills.heal, ...skills.utilities, skills.elite].flatMap((id) => (id === null ? [] : [id]))
}

export function buildSpecializationIds(character: Readonly<Gw2Character>): number[] {
  const ids = character.build_tabs.flatMap((tab) =>
    tab.build.specializations.flatMap((line) => (line.id === null ? [] : [line.id]))
  )
  return [...new Set(ids)]
}

export function buildSkillIds(character: Readonly<Gw2Character>): number[] {
  return [...new Set(character.build_tabs.flatMap((tab) => skillIdsOf(tab.build.skills)))]
}

/** Minor and major traits of every specialization, so unselected options can be shown too. */
export function buildTraitIds(specializations: Iterable<Specialization>): number[] {
  return [...new Set([...specializations].flatMap((spec) => [...spec.minor_traits, ...spec.major_traits]))]
}

function toNamedIcon(id: number | null, skills: ReadonlyMap<number, Skill>): NamedIconRef | null {
  if (id === null) return null
  const skill = skills.get(id)
  return { id, name: skill?.name ?? `Unknown skill #${id}`, icon: skill?.icon ?? null }
}

function toTraitRef(id: number, traits: ReadonlyMap<number, Trait>): TraitRef {
  const trait = traits.get(id)
  return { id, name: trait?.name ?? `Unknown trait #${id}`, icon: trait?.icon ?? null, description: trait?.description ?? '' }
}

function toSkills(skills: Readonly<RawSkills>, lookup: ReadonlyMap<number, Skill>): BuildSkills {
  return {
    heal: toNamedIcon(skills.heal, lookup),
    utilities: skills.utilities.map((id) => toNamedIcon(id, lookup)),
    elite: toNamedIcon(skills.elite, lookup)
  }
}

function toSpecializations(build: Readonly<Gw2BuildTab['build']>, lookups: Readonly<BuildLookups>): BuildSpecialization[] {
  return build.specializations.flatMap((line) => {
    const spec = line.id === null ? undefined : lookups.specializations.get(line.id)
    if (!spec) return []
    return [
      {
        id: spec.id,
        name: spec.name,
        icon: spec.icon ?? null,
        background: spec.background ?? null,
        isElite: spec.elite,
        minorTraits: spec.minor_traits.map((id) => toTraitRef(id, lookups.traits)),
        majorTraits: spec.major_traits.map((id) => toTraitRef(id, lookups.traits)),
        selectedTraitIds: line.traits.flatMap((id) => (id === null ? [] : [id]))
      }
    ]
  })
}

function toPaletteSkills(skills: Readonly<RawSkills>, paletteBySkill: ReadonlyMap<number, number>): PaletteSkills {
  const palette = (id: number | null): number => (id === null ? 0 : (paletteBySkill.get(id) ?? 0))
  return { heal: palette(skills.heal), utilities: skills.utilities.map(palette), elite: palette(skills.elite) }
}

/** Exactly two entries, so aquatic pets always land in bytes 3–4 even when a terrestrial slot is empty. */
function padPair<T>(values: readonly (T | null)[]): (T | null)[] {
  return [values[0] ?? null, values[1] ?? null]
}

/** Null when the profession (and so its skill palette) is unknown, since the code would be wrong. */
function chatLinkFor(build: Readonly<Gw2BuildTab['build']>, lookups: Readonly<BuildLookups>): string | null {
  const profession = lookups.profession
  if (!profession || profession.code === 0) return null
  const paletteBySkill = new Map(profession.skills_by_palette.map(([palette, skill]) => [skill, palette]))
  const pets = build.pets
    ? [...padPair(build.pets.terrestrial), ...padPair(build.pets.aquatic)].map((id) => id ?? 0)
    : undefined
  const legends =
    build.legends.length > 0
      ? [...padPair(build.legends), ...padPair(build.aquatic_legends)].map(legendCode)
      : undefined
  return encodeBuildChatLink({
    professionCode: profession.code,
    specializations: build.specializations.map((line) => {
      const spec = line.id === null ? undefined : lookups.specializations.get(line.id)
      return { id: line.id ?? 0, traitChoices: spec ? traitChoices(spec.major_traits, line.traits) : [] }
    }),
    terrestrialSkills: toPaletteSkills(build.skills, paletteBySkill),
    aquaticSkills: toPaletteSkills(build.aquatic_skills, paletteBySkill),
    pets,
    legends
  })
}

export function toBuildTab(tab: Readonly<Gw2BuildTab>, lookups: Readonly<BuildLookups>): BuildTab {
  return {
    tab: tab.tab,
    name: tab.build.name,
    isActive: tab.is_active,
    specializations: toSpecializations(tab.build, lookups),
    skills: toSkills(tab.build.skills, lookups.skills),
    chatLink: chatLinkFor(tab.build, lookups)
  }
}
