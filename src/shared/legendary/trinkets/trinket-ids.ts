/**
 * GW2 IDs used by the legendary trinket goals. Each was verified against the live API
 * (/v2/items, /v2/currencies, /v2/achievements, /v2/masteries, /v2/recipes) on 2026-12-04.
 * Shared armor IDs (Mystic Clover, Ecto, T6 materials, Spirit Shard) stay in `gw2-ids.ts`.
 */
import { ITEM } from '@shared/legendary/gw2-ids.ts'

export const TRINKET_ITEM = {
  aurora: 81908,
  vision: 91048,
  coalescence: 91234,
  conflux: 93105,
  transcendence: 92991,
  prismaticChampionsRegalia: 95380,
  endlessSummer: 107022,
  stellaRadians: 109070,
  strifeUnending: 109012
} as const

/** Mystic Tribute and the T6 gifts inside it. */
export const TRIBUTE_ITEM = {
  mysticTribute: 71820,
  giftOfFangs: 75744,
  giftOfScales: 75299,
  giftOfClaws: 70801,
  giftOfBones: 71123,
  giftOfBlood: 71655,
  giftOfVenom: 71787,
  giftOfTotems: 73236,
  giftOfDust: 73196
} as const

/** Components shared by several trinkets. */
export const SHARED_ITEM = {
  giftOfTheMists: 76427,
  giftOfBattle: 19678,
  giftOfGlory: 70528,
  giftOfWar: 71008,
  cubeOfStabilizedDarkEnergy: 73137,
  ballOfDarkEnergy: 71994,
  shardOfGlory: 70820,
  memoryOfBattle: 71581,
  giftOfEnergy: 19623,
  icyRunestone: 19676,
  mysticRunestone: 79418,
  bloodstoneShard: 20797,
  visionCrystal: 46746,
  crystallineIngot: 46683,
  funeraryIncense: 86093,
  globOfCondensedSpiritEnergy: 83082,
  emblemOfTheConqueror: 93146,
  emblemOfTheAvenger: 93075,
  orichalcumIngot: 19685,
  pileOfBloodstoneDust: 46731,
  empyrealFragment: 46735,
  dragoniteOre: 46733,
  globOfDarkMatter: 46681,
  giftOfResearch: ITEM.giftOfResearch
} as const

export const AURORA_ITEM = {
  sparkOfSentience: 81729,
  giftOfSentience: 81796,
  giftOfDraconicMastery: 81861,
  giftOfValor: 82008,
  giftOfBloodstoneMagic: 81815,
  giftOfDragonMagic: 82036,
  sentientSeed: 81781,
  gleamOfSentience: 81780,
  xunlaiElectrumIngot: 46743,
  bloodRuby: 79280,
  jadeShard: 80332,
  orrianPearl: 81706,
  petrifiedWood: 79469,
  freshWinterberry: 79899,
  fireOrchidBlossom: 81127
} as const

export const VISION_ITEM = {
  glimpse: 91035,
  giftOfPrescience: 90985,
  giftOfAridMastery: 91041,
  shatteredGiftOfPrescience: 91010,
  tranceStone: 91098,
  giftOfCrystallineMagic: 91124,
  giftOfEphemeralMagic: 91112,
  memoryEssenceEncapsulator: 91024,
  kralkatiteOre: 86069,
  difluoriteCrystal: 86977,
  inscribedShard: 87645,
  lumpOfMistonium: 88955,
  brandedMass: 89537,
  mistbornMote: 90783
} as const

export const COALESCENCE_ITEM = {
  hatefulSworl: 86104,
  giftOfPatience: 91193,
  giftOfCompassion: 91225,
  giftOfComplexEmotions: 88909,
  giftOfDesertMastery: 86036,
  giftOfTheDesert: 85631,
  giftOfTheRider: 86330,
  meditationLogbook: 85731,
  alembicApparatus: 88975
} as const

export const CONFLUX_ITEM = {
  giftOfTheWorld: 93190,
  warCommendation: 93101,
  giftOfWarfare: 81478,
  mistPearl: 93147,
  mistEnhancedMithril: 93248,
  giftOfWarDedication: 83259,
  giftOfConquering: 81371,
  legendarySpike: 81296,
  mistBand: 80058,
  attunedMistBand: 80793
} as const

export const TRANSCENDENCE_ITEM = {
  giftOfTheChampion: 93036,
  saltForgedMistDiamond: 93016,
  vialOfSalt: 77482,
  emblemOfVictory: 93022,
  mistDiamond: 93034,
  mistEnhancedOrichalcum: 93151,
  giftOfCompetitiveDedication: 84203,
  tomeOfTheMists: 93284,
  tomeOfKnowledge: 43766,
  giftOfSkirmishing: 77485,
  perfectMistCore: 77520,
  mistCoreFragment: 77531,
  certificateOfSupport: 77486,
  mistPendant: 79980
} as const

export const ENDLESS_SUMMER_ITEM = {
  giftOfRays: 107040,
  giftOfTheSun: 107136,
  giftOfLight: 19632,
  giftOfAscalon: 19664,
  curedHardenedLeatherSquare: 19737,
  chargedLodestone: 24305,
  sunBead: 19717,
  giftOfTheBeach: 107201,
  pileOfCoarseSand: 71641,
  leyInfusedSand: 83284,
  coralOrb: 24510,
  relicOfTheSunless: 100400,
  giftOfInfusedGems: 106975,
  purifiedRiftEssence: 100569,
  giftOfTheSurvivors: 106712,
  concentratedChromaticSap: 105848,
  chromaticSap: 106385,
  giftOfShipwreckStrandExploration: 106467,
  survivorsEnchantedCompass: 106370,
  giftOfThePeople: 105804,
  patronOfTheMagicalArtsPlaque: 105933,
  rawEnchantingStone: 105686,
  giftOfStarlitWealdExploration: 106672,
  seerWreathOfService: 106627,
  giftOfTheHylek: 106986
} as const

export const STELLA_RADIANS_ITEM = {
  giftOfGaldra: 109469,
  preservedEidolonHide: 109141,
  giftOfEternitysGardenExploration: 109114,
  giftOfRegrowth: 109361,
  giftOfShadowstones: 109161,
  shadowstoneOrb: 109274,
  shadowstoneFragment: 109459,
  shadowstoneContainmentFrame: 109715,
  giftOfRestoration: 109489,
  seerRunestone: 109666,
  vialOfLiquidShadowstone: 109391,
  thermocatalyticReagent: 46747,
  hydrocatalyticReagent: 95813,
  exoticEssenceOfLuck: 45178,
  mithrilIngot: 19684,
  elderWoodPlank: 19709,
  curedThickLeatherSquare: 19735,
  boltOfSilk: 19747
} as const

export const STRIFE_UNENDING_ITEM = {
  giftOfTheWarclaw: 109363,
  giftOfTheMistWarrior: 109686,
  giftOfTheMistwalker: 109618,
  giftOfWarProsperity: 82746,
  grandmasterMarkShard: 87557,
  pileOfRecycledSiegeEquipment: 103913
} as const

/** Account-bound stat variants of the Mistwalker Infusion; any of them unlocks Gift of the Mistwalker. */
export const MISTWALKER_INFUSION_IDS: readonly number[] = [99784, 99789, 99790, 99809, 99824, 99839, 99848, 99850]

export const TRINKET_CURRENCY = {
  karma: 2,
  badgeOfHonor: 15,
  wvwSkirmishClaimTicket: 26,
  magnetiteShard: 28,
  pvpLeagueTicket: 30,
  unboundMagic: 32,
  ascendedShardsOfGlory: 33,
  elegyMosaic: 35,
  volatileMagic: 45,
  researchNote: 61,
  talesOfDungeonDelving: 69,
  antiquatedDucat: 81,
  testimonyOfCastoranHeroics: 82,
  aetherRichSap: 83
} as const

export const TRINKET_ACHIEVEMENT = {
  conspiracyOfDunces: 3053,
  tokenCollector: 3129,
  cinBusiness: 3383,
  lessonsLearned: 3429,
  bloodstoneFenMaster: 3500,
  emberBayMaster: 3529,
  bitterfrostFrontierMaster: 3499,
  lakeDoricMaster: 3491,
  draconisMonsMaster: 3547,
  sirensLandingMaster: 3495,
  auroraAwakening: 3522,
  auroraEmpowering: 3489,
  ridingSkyscales: 4745,
  visionsOfIstan: 4765,
  visionsOfSandsweptIsles: 4774,
  visionsOfKourna: 4760,
  visionsOfJahai: 4770,
  visionsOfThunderheadPeaks: 4764,
  visionsOfDragonfall: 4757,
  visionAwakening: 4762,
  visionFarsight: 4771,
  coalescenceUnbridled: 4035,
  coalescenceTheGift: 4412,
  coalescenceCulmination: 4805,
  emblemOfTheConqueror: 5220,
  emblemOfVictory: 5213,
  emblemOfTheAvenger: 5198,
  seasonsOfTheDragons: 5790,
  endConjecture: 5960,
  shipwreckStrandMastery: 8880,
  starlitWealdMastery: 9057,
  radianceOfTheSunGod: 9183,
  eternitysGardenMastery: 9265,
  glimmeringResinWeaponCollector: 9344,
  mistsResearch: 6933,
  mistsResearchStrifeUnending: 9244
} as const

/** The 23 "Return to" metas counted by Seasons of the Dragons (End Conjecture is the 24th). */
export const RETURN_TO_ACHIEVEMENTS: readonly { name: string; id: number }[] = [
  { name: 'Dry Top 1', id: 5773 },
  { name: 'Dry Top 2', id: 5804 },
  { name: 'Silverwastes 1', id: 5829 },
  { name: 'Silverwastes 2', id: 5758 },
  { name: 'Bloodstone Fen', id: 5742 },
  { name: 'Ember Bay', id: 5743 },
  { name: 'Bitterfrost Frontier', id: 5779 },
  { name: 'Lake Doric', id: 5756 },
  { name: 'Draconis Mons', id: 5751 },
  { name: "Siren's Landing", id: 5748 },
  { name: 'Domain of Istan', id: 5948 },
  { name: 'Sandswept Isles', id: 5884 },
  { name: 'Domain of Kourna', id: 6005 },
  { name: 'Jahai Bluffs', id: 5901 },
  { name: 'Thunderhead Peaks', id: 6023 },
  { name: 'Dragonfall', id: 5995 },
  { name: 'Grothmar Valley', id: 5888 },
  { name: 'Bjora Marches 1', id: 5991 },
  { name: 'Bjora Marches 2', id: 6024 },
  { name: 'Eye of the North', id: 5886 },
  { name: 'Drizzlewood Coast 1', id: 5869 },
  { name: 'Drizzlewood Coast 2', id: 5926 },
  { name: 'Dragonstorm', id: 5861 }
]

/** Mastery track IDs; `level` in checks is the 0-based index into /v2/masteries levels. */
export const TRINKET_MASTERY = {
  raptor: 14,
  skimmer: 15,
  springer: 17,
  jackal: 18,
  skyscale: 21
} as const

/** Discipline recipes learned from a sheet (Mystic Forge recipes have no recipe ID). */
export const TRINKET_RECIPE = {
  giftOfEnergy: 4315,
  giftOfLight: 843,
  purifiedRiftEssence: 14035
} as const
