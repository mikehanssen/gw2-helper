/**
 * GW2 IDs used by the mount goals. Each was verified against the live API (/v2/achievements, /v2/items)
 * and the GW2 wiki on 2026-12-18.
 */

export const SIEGE_TURTLE_ACHIEVEMENT = {
  stompingAround: 6176,
  startingSmall: 6408,
  gettingStronger: 6066,
  suitingUp: 6099
} as const

/** Bits of Stomping Around, in the order the API lists them. */
export const STOMPING_AROUND_BIT = {
  turtleEgg: 0,
  meetRota: 1,
  startingSmall: 2,
  feedingOptions: 3,
  gettingStronger: 4,
  saddleConstruction: 5,
  suitingUp: 6,
  receiveTurtle: 7
} as const

/** Raw ingredients Fidget turns into collection items, and those collection items. */
export const SIEGE_TURTLE_ITEM = {
  kaleLeaf: 12333,
  carrot: 12134,
  headOfLettuce: 12238,
  strawberry: 12253,
  boxOfChoppedKale: 97047,
  packOfChoppedCarrots: 96459,
  pileOfChoppedLettuce: 96039,
  bowlOfChoppedStrawberries: 97510,
  fineFishFillet: 96762,
  fabulousFishFillet: 97690,
  flavorfulFishFillet: 96943,
  fantasticFishFillet: 95663,
  bowlOfChoppedFineFish: 95838,
  bowlOfChoppedFabulousFish: 97539,
  bowlOfChoppedFlavorfulFish: 97597,
  bowlOfChoppedFantasticFish: 96452,
  unidentifiedDye: 20323,
  saddleColorSelection: 97851,
  turretPlans: 97605,
  thrusterPlans: 97208
} as const
