import { z } from 'zod'

export interface CompletionMap {
  /** /v2/maps ID. */
  id: number
  name: string
}

export interface CompletionRegion {
  name: string
  maps: readonly CompletionMap[]
}

export interface CompletionGroup {
  id: string
  name: string
  /** Core Tyria completion rewards the Gift of Exploration. */
  grantsGiftOfExploration: boolean
  regions: readonly CompletionRegion[]
}

/** IDs are the explorable maps from /v2/maps; the API has no per-character completion, so these are ticked by hand. */
export const MAP_COMPLETION_GROUPS: readonly CompletionGroup[] = [
  {
    id: 'core',
    name: 'Core Tyria',
    grantsGiftOfExploration: true,
    regions: [
      {
        name: 'Ascalon',
        maps: [
          { id: 218, name: 'Black Citadel' },
          { id: 19, name: 'Plains of Ashford' },
          { id: 32, name: 'Diessa Plateau' },
          { id: 21, name: 'Fields of Ruin' },
          { id: 20, name: 'Blazeridge Steppes' },
          { id: 25, name: 'Iron Marches' },
          { id: 22, name: 'Fireheart Rise' }
        ]
      },
      {
        name: 'Kryta',
        maps: [
          { id: 50, name: "Lion's Arch" },
          { id: 18, name: "Divinity's Reach" },
          { id: 15, name: 'Queensdale' },
          { id: 23, name: 'Kessex Hills' },
          { id: 24, name: 'Gendarran Fields' },
          { id: 17, name: 'Harathi Hinterlands' },
          { id: 73, name: 'Bloodtide Coast' }
        ]
      },
      {
        name: 'Maguuma Jungle',
        maps: [
          { id: 139, name: 'Rata Sum' },
          { id: 91, name: 'The Grove' },
          { id: 35, name: 'Metrica Province' },
          { id: 34, name: 'Caledon Forest' },
          { id: 54, name: 'Brisban Wildlands' },
          { id: 53, name: 'Sparkfly Fen' },
          { id: 39, name: 'Mount Maelstrom' }
        ]
      },
      {
        name: 'Shiverpeak Mountains',
        maps: [
          { id: 326, name: 'Hoelbrak' },
          { id: 28, name: 'Wayfarer Foothills' },
          { id: 31, name: 'Snowden Drifts' },
          { id: 27, name: "Lornar's Pass" },
          { id: 26, name: 'Dredgehaunt Cliffs' },
          { id: 29, name: 'Timberline Falls' },
          { id: 30, name: 'Frostgorge Sound' }
        ]
      },
      {
        name: 'Ruins of Orr',
        maps: [
          { id: 51, name: 'Straits of Devastation' },
          { id: 65, name: "Malchor's Leap" },
          { id: 62, name: 'Cursed Shore' }
        ]
      }
    ]
  },
  {
    id: 'lw1',
    name: 'Living World Season 1',
    grantsGiftOfExploration: false,
    regions: [{ name: 'Kryta', maps: [{ id: 873, name: 'Southsun Cove' }] }]
  },
  {
    id: 'lw2',
    name: 'Living World Season 2',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Maguuma Wastes',
        maps: [
          { id: 988, name: 'Dry Top' },
          { id: 1015, name: 'The Silverwastes' }
        ]
      }
    ]
  },
  {
    id: 'hot',
    name: 'Heart of Thorns',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Heart of Maguuma',
        maps: [
          { id: 1052, name: 'Verdant Brink' },
          { id: 1043, name: 'Auric Basin' },
          { id: 1045, name: 'Tangled Depths' },
          { id: 1041, name: "Dragon's Stand" }
        ]
      }
    ]
  },
  {
    id: 'lw3',
    name: 'Living World Season 3',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Living World Season 3',
        maps: [
          { id: 1165, name: 'Bloodstone Fen' },
          { id: 1175, name: 'Ember Bay' },
          { id: 1178, name: 'Bitterfrost Frontier' },
          { id: 1185, name: 'Lake Doric' },
          { id: 1195, name: 'Draconis Mons' },
          { id: 1203, name: "Siren's Landing" }
        ]
      }
    ]
  },
  {
    id: 'pof',
    name: 'Path of Fire',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Crystal Desert',
        maps: [
          { id: 1210, name: 'Crystal Oasis' },
          { id: 1211, name: 'Desert Highlands' },
          { id: 1228, name: 'Elon Riverlands' },
          { id: 1226, name: 'The Desolation' },
          { id: 1248, name: 'Domain of Vabbi' }
        ]
      }
    ]
  },
  {
    id: 'lw4',
    name: 'Living World Season 4',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Living World Season 4',
        maps: [
          { id: 1263, name: 'Domain of Istan' },
          { id: 1271, name: 'Sandswept Isles' },
          { id: 1288, name: 'Domain of Kourna' },
          { id: 1301, name: 'Jahai Bluffs' },
          { id: 1310, name: 'Thunderhead Peaks' },
          { id: 1317, name: 'Dragonfall' }
        ]
      }
    ]
  },
  {
    id: 'ibs',
    name: 'The Icebrood Saga',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Shiverpeak Mountains',
        maps: [
          { id: 1330, name: 'Grothmar Valley' },
          { id: 1343, name: 'Bjora Marches' },
          { id: 1371, name: 'Drizzlewood Coast' }
        ]
      }
    ]
  },
  {
    id: 'eod',
    name: 'End of Dragons',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Cantha',
        maps: [
          { id: 1442, name: 'Seitung Province' },
          { id: 1438, name: 'New Kaineng City' },
          { id: 1452, name: 'The Echovald Wilds' },
          { id: 1422, name: "Dragon's End" },
          { id: 1490, name: 'Gyala Delve' }
        ]
      }
    ]
  },
  {
    id: 'soto',
    name: 'Secrets of the Obscure',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Horn of Maguuma',
        maps: [
          { id: 1510, name: 'Skywatch Archipelago' },
          { id: 1517, name: 'Amnytas' },
          { id: 1526, name: 'Inner Nayos' }
        ]
      }
    ]
  },
  {
    id: 'jw',
    name: 'Janthir Wilds',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Janthir',
        maps: [
          { id: 1550, name: 'Lowland Shore' },
          { id: 1554, name: 'Janthir Syntri' },
          { id: 1575, name: 'Mistburned Barrens' },
          { id: 1574, name: 'Bava Nisos' }
        ]
      }
    ]
  },
  {
    id: 'voe',
    name: 'Visions of Eternity',
    grantsGiftOfExploration: false,
    regions: [
      {
        name: 'Castora',
        maps: [
          { id: 1595, name: 'Shipwreck Strand' },
          { id: 1593, name: 'Starlit Weald' },
          { id: 1633, name: 'Leyspring Hollows' },
          { id: 1622, name: "Eternity's Garden" }
        ]
      }
    ]
  }
]

const KNOWN_MAP_IDS: ReadonlySet<number> = new Set(
  MAP_COMPLETION_GROUPS.flatMap((group) => group.regions.flatMap((region) => region.maps.map((map) => map.id)))
)

export const mapIdSchema = z
  .number()
  .int()
  .refine((id) => KNOWN_MAP_IDS.has(id), 'Unknown map')

export function groupMapIds(group: Readonly<CompletionGroup>): number[] {
  return group.regions.flatMap((region) => region.maps.map((map) => map.id))
}

export function completionSummary(
  group: Readonly<CompletionGroup>,
  completedMapIds: readonly number[]
): { completed: number; total: number; percent: number } {
  const ids = groupMapIds(group)
  const done = new Set(completedMapIds)
  const completed = ids.filter((id) => done.has(id)).length
  return { completed, total: ids.length, percent: ids.length > 0 ? (completed / ids.length) * 100 : 0 }
}

/** Gift of Exploration progress from the hand-ticked Core Tyria maps. */
export function giftOfExplorationPercent(completedMapIds: readonly number[]): number {
  const core = MAP_COMPLETION_GROUPS.find((group) => group.grantsGiftOfExploration)
  return core ? completionSummary(core, completedMapIds).percent : 0
}

/** Adds or removes one map without mutating the list; the result is sorted and unique. */
export function withMapCompleted(completedMapIds: readonly number[], mapId: number, isCompleted: boolean): number[] {
  const next = new Set(completedMapIds)
  if (isCompleted) next.add(mapId)
  else next.delete(mapId)
  return [...next].sort((a, b) => a - b)
}
