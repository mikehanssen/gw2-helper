/**
 * GW2 IDs used by the legendary armor tracker. Each was verified against the live API
 * (/v2/items, /v2/currencies, /v2/achievements, /v2/masteries, /v2/recipes/search) on 2026-11-30.
 */

export const ITEM = {
  mysticClover: 19675,
  obsidianShard: 19925,
  eldritchScroll: 20852,
  globOfEctoplasm: 19721,
  mysticCoin: 19976,
  amalgamatedRiftEssence: 100930,
  giftOfExpertise: 100852,
  giftOfMagicalProsperity: 100512,
  giftOfMightyProsperity: 100933,
  giftOfStormySkies: 100288,
  giftOfTheAstralWard: 100466,
  giftOfSkywatchArchipelago: 100544,
  giftOfAmnytas: 100798,
  giftOfInnerNayos: 101595,
  giftOfPersistence: 99962,
  giftOfCondensedMight: 70867,
  giftOfCondensedMagic: 76530,
  giftOfResearch: 97655,
  giftOfCraftsmanship: 77451,
  caseOfCapturedLightning: 100267,
  pouchOfStardust: 99964,
  clotOfCongealedScreams: 100098,
  giftOfProwess: 78989,
  giftOfProsperity: 78866,
  giftOfDedication: 78936,
  giftOfThePact: 78793,
  auricIngot: 73537,
  reclaimedMetalPlate: 74356,
  chakEgg: 72205,
  viciousFang: 24357,
  armoredScale: 24289,
  viciousClaw: 24351,
  ancientBone: 24358,
  vialOfPowerfulBlood: 24295,
  powerfulVenomSac: 24283,
  elaborateTotem: 24300,
  pileOfCrystallineDust: 24277
} as const

export const CURRENCY = {
  airshipPart: 19,
  leyLineCrystal: 20,
  lumpOfAurillium: 22,
  spiritShard: 23,
  provisionerToken: 29,
  ancientCoin: 66,
  legendaryInsight: 70,
  staticCharge: 72,
  pinchOfStardust: 73,
  calcifiedGasp: 75
} as const

export const ACHIEVEMENT = {
  astralThought: 7214,
  astralBearing: 7098,
  astralHeartbeat: 7096,
  astralGrasp: 7219,
  astralStride: 7240,
  astralFootprints: 7051,
  legendaryPathAstralGifts: 7128,
  thatsQualityArmor: 7802,
  envoyArmorI: 2646,
  envoyArmorII: 3012,
  legendaryArmorer: 3459
} as const

/** Obsidian precursor per slot; the same Arcanum serves all three weights. */
export const ARCANUM_BY_SLOT = {
  helm: 100706,
  shoulders: 100524,
  coat: 100509,
  gloves: 100050,
  leggings: 100198,
  boots: 100946
} as const

/** Arcanum of Astral Thought, Bearing, Heartbeat, Grasp, Stride and Footprints (Obsidian precursors). */
export const ARCANUM_ITEM_IDS: readonly number[] = Object.values(ARCANUM_BY_SLOT)

/** Perfected Envoy precursors (ascended, often equipped). Verified against /v2/items on 2026-11-30. */
export const REFINED_ENVOY_BY_WEIGHT = {
  light: { helm: 80441, shoulders: 80264, coat: 80120, gloves: 80460, leggings: 80275, boots: 80583 },
  medium: { helm: 80634, shoulders: 80366, coat: 80607, gloves: 80658, leggings: 80675, boots: 80177 },
  heavy: { helm: 80387, shoulders: 80236, coat: 80648, gloves: 80673, leggings: 80427, boots: 80127 }
} as const

export const MASTERY = {
  astralWard: 37
} as const

/** Index of "Obsidian Armor Crafting" in the Astral Ward mastery's levels array. */
export const OBSIDIAN_ARMOR_CRAFTING_LEVEL = 4

/**
 * Taught by Recipe: Amalgamated Rift Essence (item 100599, `details.recipe_id`). /v2/recipes doesn't list it,
 * but learned recipes still appear in /v2/account/recipes by ID.
 */
export const AMALGAMATED_RIFT_ESSENCE_RECIPE = 14025

/** Recipes unlocked by Recipe: Legendary Obsidian Armor (one per piece and weight). */
export const OBSIDIAN_ARMOR_RECIPES: readonly number[] = [
  13946, 13948, 13972, 13983, 14005, 14034, 14073, 14074, 14075, 14076, 14077, 14078, 14079, 14080, 14081, 14082,
  14083, 14084
]
