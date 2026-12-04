import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const MISTS_RESEARCH_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Speak to Dugan',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Speak to Dugan. Can be found in the spawn area of any team in Eternal Battlegrounds or any of the three Borderlands.',
    wikiPath: 'Dugan'
  },
  {
    bit: 1,
    name: 'Investigate the Krait Reliquary in Darkrait Inlet',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Krait Reliquary in Darkrait Inlet. Interact with the hero point in the south of Eternal Battlegrounds.',
    wikiPath: 'Krait_Reliquary'
  },
  {
    bit: 2,
    name: 'Investigate the Dredge Furnace in Molevekian Delve',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Dredge Furnace in Molevekian Delve. Interact with the hero point in the north-west of Eternal Battlegrounds.',
    wikiPath: 'Dredge_Furnace'
  },
  {
    bit: 3,
    name: 'Investigate the Harpy Nesting Grounds in Orgath Uplands',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Harpy Nesting Grounds in Orgath Uplands. Interact with the hero point in the north-east of Eternal Battlegrounds.',
    wikiPath: 'Harpy_Nesting_Grounds'
  },
  {
    bit: 4,
    name: 'Investigate the Heart of Stone inside Stonemist Castle',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Heart of Stone inside Stonemist Castle. Interact with the hero point in Stonemist Castle, in the center of Eternal Battlegrounds.',
    wikiPath: 'Heart_of_Stone'
  },
  {
    bit: 5,
    name: 'Investigate the Centaur Totem in the Spiritholme',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Centaur Totem in the Spiritholme. Interact with the hero point in the north-east of Blue Alpine Borderlands.',
    wikiPath: 'Centaur_Totem'
  },
  {
    bit: 6,
    name: 'Investigate the Skritt Shiny in the Titanpaw',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Investigate the Skritt Shiny in the Titanpaw. Interact with the hero point in the north-west of Green Alpine Borderlands.',
    wikiPath: 'Skritt_Shiny'
  },
  {
    bit: 7,
    name: "Investigate the Mysterious Energy in Darra's Maze",
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      "Investigate the Mysterious Energy in Darra's Maze. Interact with the hero point in the south of the central area of Red Desert Borderlands.",
    wikiPath: 'Mysterious_Energy'
  }
]

export const MISTS_RESEARCH_STRIFE_UNENDING_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Check in with Dugan',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Check in with Dugan. Can be found in the spawn area of any team in World vs. World maps (except Edge of the Mists). Requires the Mists Research achievement.',
    wikiPath: 'Dugan'
  },
  {
    bit: 1,
    name: 'After equipping a Mistwalker Infusion, kill 100 enemy players',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'After equipping a Mistwalker Infusion, kill 100 enemy players. The infusion can either be bought on the trading post, or purchased from Dugan. Note that the kill count is preserved, even if using the same infusion across multiple characters. Track by the Mists Research: Strife Unending.',
    wikiPath: 'Mistwalker_Infusion'
  },
  {
    bit: 2,
    name: "Find the warclaw tamer in Zraith's Beacon",
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      "Find the warclaw tamer in Zraith's Beacon. Phongluamthan the Tamer and his two warclaws can be found in an area nearby but under the end of the jumping puzzle, near the Orichalcum Ore node.",
    wikiPath: "Zraith's_Beacon"
  },
  {
    bit: 3,
    name: 'Capture the forge in the Edge of the Mists and talk to the smith there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Capture the forge in the Edge of the Mists and talk to the smith there. Talk to Champion Norn Smith at the Forge (EotM blue side, Frostreach Region)',
    wikiPath: 'Forge_(point_of_interest)'
  },
  {
    bit: 4,
    name: 'Capture and commune with the altar in the Edge of the Mists',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Capture and commune with the altar in the Edge of the Mists. Interact with Altar (object) (EotM green side, Overgrowth Region)',
    wikiPath: 'Altar_(object)'
  },
  {
    bit: 5,
    name: 'Capture the workshop in the Edge of the Mists and talk to the mechanic there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Capture the workshop in the Edge of the Mists and talk to the mechanic there. Talk to Champion Charr Mechanic at the Workshop (EotM red side, Badlands Region)',
    wikiPath: 'Workshop_(area)'
  },
  {
    bit: 6,
    name: 'Capture the keep of an enemy team in Eternal Battlegrounds and talk to the warclaw spirit there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      "Capture the keep of an enemy team in Eternal Battlegrounds and talk to the warclaw spirit there. The Warclaw Spirit will spawn by the lord's rooms upon capture. (enemy team EBG keeps only)",
    wikiPath: 'Keep'
  },
  {
    bit: 7,
    name: 'Capture Askalion Hills in Alpine Borderlands and talk to the warclaw spirit there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      "Capture Askalion Hills in Alpine Borderlands and talk to the warclaw spirit there. East side of Blue Alpine Borderlands. Warclaw outside the lord's room (BBL Hills)",
    wikiPath: 'Askalion_Hills'
  },
  {
    bit: 8,
    name: 'Capture Dreadfall Bay in Alpine Borderlands and talk to the warclaw spirit there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      "Capture Dreadfall Bay in Alpine Borderlands and talk to the warclaw spirit there. West side of Green Alpine Borderlands. Warclaw Spirit will spawn outside the lord's room right next to the stairs. (GBL Bay)",
    wikiPath: 'Dreadfall_Bay'
  },
  {
    bit: 9,
    name: 'Capture Stoic Rampart in Desert Borderlands and talk to the warclaw spirit there',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction:
      'Capture Stoic Rampart in Desert Borderlands and talk to the warclaw spirit there. Warclaw West side of the lords area. (RBL Earth Keep)',
    wikiPath: 'Stoic_Rampart'
  },
  {
    bit: 10,
    name: 'Return to Dugan',
    iconUrl: `${RENDER}2BBA251A24A2C1A0A305D561580449AF5B55F54F/338457.png`,
    instruction: 'Return to Dugan. Requires all previous steps to be completed.',
    wikiPath: 'Mists_Research:_Strife_Unending'
  }
]
