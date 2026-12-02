/**
 * Each fractal runs at four fixed scales, one per tier. Taken from the wiki's Template:Fractal info;
 * the API doesn't expose it, and ArenaNet only reshuffles it when a new fractal is released.
 */
const SCALES_BY_FRACTAL: ReadonlyArray<readonly [string, readonly number[]]> = [
  ['Aetherblade', [14, 45, 65, 92]],
  ['Aquatic Ruins', [7, 26, 61, 76]],
  ['Captain Mai Trin Boss', [18, 42, 71, 90]],
  ['Chaos', [13, 30, 63, 88]],
  ['Cliffside', [6, 46, 68, 93]],
  ['Deepstone', [11, 33, 67, 84]],
  ['Kinfall', [17, 38, 70, 95]],
  ['Lonely Tower', [25, 50, 75, 100]],
  ['Molten Boss', [10, 40, 69, 89]],
  ['Molten Furnace', [9, 39, 58, 83]],
  ['Nightmare', [22, 47, 72, 96]],
  ['Shattered Observatory', [23, 48, 73, 97]],
  ['Silent Surf', [21, 43, 66, 99]],
  ["Siren's Reef", [12, 37, 54, 78]],
  ['Snowblind', [3, 27, 51, 86]],
  ['Solid Ocean', [20, 35, 60, 80]],
  ['Solitary Throne', [19, 44, 64, 94]],
  ['Sunqua Peak', [24, 49, 74, 98]],
  ['Swampland', [5, 32, 56, 77]],
  ['Thaumanova Reactor', [15, 34, 55, 82]],
  ['Twilight Oasis', [16, 41, 59, 87]],
  ['Uncategorized', [2, 36, 62, 79]],
  ['Underground Facility', [8, 29, 53, 81]],
  ['Urban Battleground', [4, 31, 57, 85]],
  ['Volcanic', [1, 28, 52, 91]]
]

const FRACTAL_BY_SCALE: ReadonlyMap<number, string> = new Map(
  SCALES_BY_FRACTAL.flatMap(([name, scales]) => scales.map((scale) => [scale, name] as const))
)

/** The fractal at this difficulty scale; null outside 1–100. */
export function fractalAtScale(scale: number): string | null {
  return FRACTAL_BY_SCALE.get(scale) ?? null
}
