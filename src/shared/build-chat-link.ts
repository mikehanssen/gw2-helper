/**
 * Encodes the in-game build template chat code (`[&D...]`), link type 0x0D. Layout:
 * header, profession, 3 × (specialization, trait choices), 10 × uint16 skill palette IDs
 * (terrestrial/aquatic pairs), 16 profession-specific bytes, then empty weapon sections.
 */
const BUILD_LINK_TYPE = 0x0d
const PROFESSION_DATA_LENGTH = 16
/** Empty weapon and skill override sections, as current game-generated codes end. */
const EMPTY_TRAILER = [0, 0, 0]
const SPECIALIZATION_COUNT = 3
const UTILITY_COUNT = 3
const TRAITS_PER_TIER = 3
const TIER_COUNT = 3
const BITS_PER_TIER = 2

export interface PaletteSkills {
  heal: number
  utilities: readonly number[]
  elite: number
}

export interface BuildChatLinkSpecialization {
  /** 0 when the line is empty. */
  id: number
  /** Per tier: 0 none, 1 top, 2 middle, 3 bottom. */
  traitChoices: readonly number[]
}

export interface BuildChatLinkInput {
  professionCode: number
  specializations: readonly BuildChatLinkSpecialization[]
  terrestrialSkills: PaletteSkills
  aquaticSkills: PaletteSkills
  /** Ranger pet IDs: two terrestrial then two aquatic. */
  pets?: readonly number[]
  /** Revenant legend codes: two terrestrial then two aquatic. */
  legends?: readonly number[]
}

/** Position (1–3) of the selected trait within its tier, or 0 when nothing in that tier is selected. */
export function traitChoices(majorTraitIds: readonly number[], selectedTraitIds: readonly (number | null)[]): number[] {
  return Array.from({ length: TIER_COUNT }, (_, tier) => {
    const tierTraits = majorTraitIds.slice(tier * TRAITS_PER_TIER, (tier + 1) * TRAITS_PER_TIER)
    const index = tierTraits.findIndex((id) => selectedTraitIds.includes(id))
    return index === -1 ? 0 : index + 1
  })
}

/** Revenant legend IDs look like `Legend3`; the chat code stores the number. */
export function legendCode(legendId: string | null): number {
  const match = legendId ? /^Legend(\d+)$/.exec(legendId) : null
  return match ? Number(match[1]) : 0
}

function uint16(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff]
}

function padded(values: readonly number[], length: number): number[] {
  return Array.from({ length }, (_, index) => values[index] ?? 0)
}

function toBase64(bytes: readonly number[]): string {
  return btoa(String.fromCharCode(...bytes))
}

export function encodeBuildChatLink(input: Readonly<BuildChatLinkInput>): string {
  const specializations = padded([], SPECIALIZATION_COUNT).map((_, index) => {
    const specialization = input.specializations[index]
    if (!specialization) return [0, 0]
    const choices = padded(specialization.traitChoices, TIER_COUNT)
    const packed = choices.reduce((byte, choice, tier) => byte | ((choice & 0b11) << (tier * BITS_PER_TIER)), 0)
    return [specialization.id & 0xff, packed]
  })

  const terrestrial = input.terrestrialSkills
  const aquatic = input.aquaticSkills
  const terrestrialUtilities = padded(terrestrial.utilities, UTILITY_COUNT)
  const aquaticUtilities = padded(aquatic.utilities, UTILITY_COUNT)
  const skillPairs = [
    [terrestrial.heal, aquatic.heal],
    ...terrestrialUtilities.map((utility, index) => [utility, aquaticUtilities[index] ?? 0]),
    [terrestrial.elite, aquatic.elite]
  ]

  const professionData = padded(input.pets ?? input.legends ?? [], PROFESSION_DATA_LENGTH)

  const bytes = [
    BUILD_LINK_TYPE,
    input.professionCode & 0xff,
    ...specializations.flat(),
    ...skillPairs.flat().flatMap(uint16),
    ...professionData.map((value) => value & 0xff),
    ...EMPTY_TRAILER
  ]
  return `[&${toBase64(bytes)}]`
}
