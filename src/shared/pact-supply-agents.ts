import { encodeMapChatLink } from '@shared/map-chat-link.ts'

const MS_PER_DAY = 24 * 60 * 60 * 1000
/** The wiki's rotation anchor (Template:Pact Supply Network Agent row): index 0, agents move daily at 08:00 UTC. */
const ROTATION_ANCHOR_MS = Date.UTC(2015, 9, 29, 8)
const MOVE_HOUR_UTC = 8

export interface PactAgentLocation {
  name: string
  map: string
  /** Point of interest or waypoint ID, used for the in-game chat link. */
  poiId: number
}

export interface PactAgent {
  name: string
  region: string
  /** One location per rotation day (0–6). */
  rotation: readonly PactAgentLocation[]
}

export interface PactAgentToday {
  name: string
  region: string
  location: PactAgentLocation
  chatLink: string
}

export const PACT_AGENTS: readonly PactAgent[] = [
  {
    name: 'Mehem the Traveled',
    region: 'Maguuma Wastes',
    rotation: [
      { name: 'Blue Oasis', map: 'The Silverwastes', poiId: 1963 },
      { name: 'Repair Station', map: 'Dry Top', poiId: 1940 },
      { name: 'Camp Resolve Waypoint', map: 'The Silverwastes', poiId: 1919 },
      { name: "Azarr's Arbor", map: 'Dry Top', poiId: 1929 },
      { name: 'Restoration Refuge', map: 'Dry Top', poiId: 1927 },
      { name: 'Camp Resolve Waypoint', map: 'The Silverwastes', poiId: 1919 },
      { name: 'Town of Prosperity', map: 'Dry Top', poiId: 1918 }
    ]
  },
  {
    name: 'The Fox',
    region: 'Maguuma Jungle',
    rotation: [
      { name: 'Seraph Protectors', map: 'Brisban Wildlands', poiId: 79 },
      { name: 'Breth Ayahusasca', map: 'Mount Maelstrom', poiId: 707 },
      { name: "Gallant's Folly", map: 'Mount Maelstrom', poiId: 697 },
      { name: 'Mabon Waypoint', map: 'Caledon Forest', poiId: 314 },
      { name: 'Lionguard Waystation Waypoint', map: 'Caledon Forest', poiId: 844 },
      { name: 'Desider Atum Waypoint', map: 'Metrica Province', poiId: 72 },
      { name: 'Swampwatch Post', map: 'Sparkfly Fen', poiId: 450 }
    ]
  },
  {
    name: 'Specialist Yana',
    region: 'Ruins of Orr',
    rotation: [
      { name: 'Armada Harbor', map: 'Straits of Devastation', poiId: 1021 },
      { name: 'Shelter Docks', map: "Malchor's Leap", poiId: 667 },
      { name: "Augur's Torch", map: 'Cursed Shore', poiId: 785 },
      { name: 'Fort Trinity Waypoint', map: 'Straits of Devastation', poiId: 750 },
      { name: 'Rally Waypoint', map: 'Straits of Devastation', poiId: 1234 },
      { name: 'Waste Hollows Waypoint', map: "Malchor's Leap", poiId: 680 },
      { name: 'Caer Shadowfain', map: 'Cursed Shore', poiId: 765 }
    ]
  },
  {
    name: 'Lady Derwena',
    region: 'Kryta',
    rotation: [
      { name: 'Altar Brook Trading Post', map: 'Queensdale', poiId: 131 },
      { name: 'Pearl Islet Waypoint', map: 'Southsun Cove', poiId: 1749 },
      { name: 'Vigil Keep Waypoint', map: 'Gendarran Fields', poiId: 402 },
      { name: 'Mudflat Camp', map: 'Bloodtide Coast', poiId: 45 },
      { name: 'Marshwatch Haven Waypoint', map: 'Bloodtide Coast', poiId: 422 },
      { name: 'Garenhoff', map: 'Kessex Hills', poiId: 25 },
      { name: 'Shieldbluff Waypoint', map: 'Harathi Hinterlands', poiId: 166 }
    ]
  },
  {
    name: 'Despina Katelyn',
    region: 'Shiverpeak Mountains',
    rotation: [
      { name: 'Rocklair', map: "Lornar's Pass", poiId: 1629 },
      { name: 'Dolyak Pass Waypoint', map: 'Wayfarer Foothills', poiId: 379 },
      { name: 'Balddistead', map: 'Timberline Falls', poiId: 578 },
      { name: 'Blue Ice Shining Waypoint', map: 'Frostgorge Sound', poiId: 645 },
      { name: 'Ridgerock Camp Waypoint', map: 'Frostgorge Sound', poiId: 643 },
      { name: "Travelen's Waypoint", map: 'Dredgehaunt Cliffs', poiId: 612 },
      { name: 'Mennerheim', map: 'Snowden Drifts', poiId: 824 }
    ]
  },
  {
    name: 'Verma Giftrender',
    region: 'Ascalon',
    rotation: [
      { name: 'Village of Scalecatch Waypoint', map: 'Iron Marches', poiId: 487 },
      { name: 'Hawkgates Waypoint', map: 'Fields of Ruin', poiId: 211 },
      { name: 'Bovarin Estate', map: 'Diessa Plateau', poiId: 272 },
      { name: 'Snow Ridge Camp Waypoint', map: 'Fireheart Rise', poiId: 545 },
      { name: 'Haymal Gore', map: 'Fireheart Rise', poiId: 527 },
      { name: 'Temperus Point Waypoint', map: 'Plains of Ashford', poiId: 387 },
      { name: 'Ferrusatos Village', map: 'Blazeridge Steppes', poiId: 497 }
    ]
  }
]

/** Rotation day (0–6) at `now`; every agent shares it. */
export function pactAgentRotationIndex(now: Date): number {
  const days = Math.floor((now.getTime() - ROTATION_ANCHOR_MS) / MS_PER_DAY)
  return ((days % 7) + 7) % 7
}

/** Next time the agents move (08:00 UTC) strictly after `now`. */
export function nextPactAgentMove(now: Date): Date {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), MOVE_HOUR_UTC)
  return new Date(today > now.getTime() ? today : today + MS_PER_DAY)
}

export function pactAgentsToday(now: Date): PactAgentToday[] {
  const index = pactAgentRotationIndex(now)
  return PACT_AGENTS.flatMap(({ name, region, rotation }) => {
    const location = rotation[index]
    return location ? [{ name, region, location, chatLink: encodeMapChatLink(location.poiId) }] : []
  })
}
