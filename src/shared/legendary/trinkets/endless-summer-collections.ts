import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const RADIANCE_OF_THE_SUN_GOD_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Speak to the hylek shaman in Shipwreck Strand',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Speak to the hylek shaman in Shipwreck Strand. Speak to Shaman Palak the hylek Legendary Crafting vendor, found standing on the cliff northeast of Hullgarden Pier Waypoint in Shipwreck Strand.',
    tip: 'Nearest: Hullgarden Pier Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 1,
    name: 'Defeat Tequatl the Sunless',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Defeat Tequatl the Sunless. Defeat the world boss Tequatl the Sunless in the [Group Event] Defeat Tequatl the Sunless (65) event.',
    tip: 'Nearest: Splintered Coast Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 2,
    name: 'Find the Shard of Zintl in Wychmire Swamp',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Find the Shard of Zintl in Wychmire Swamp. Complete the Tears of Itlaocol mini-dungeon in Caledon Forest and loot the final chest.',
    tip: 'Nearest: Falias Thorp Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 3,
    name: "Find Palak's Acolyte in Jelako Cliffrise",
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      "Find Palak's Acolyte in Jelako Cliffrise. Talk to Veteran Hylek Nahualli slightly northeast of Jelako Waypoint in Jelako Cliffrise.",
    tip: 'Nearest: Jelako Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 4,
    name: 'Help shore up hylek defenses in Jelako Cliffrise',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Help shore up hylek defenses in Jelako Cliffrise. Complete the Help Shore up Hylek Defenses (54) renown heart. This will auto-complete if you have done the heart before.',
    tip: 'Nearest: Jelako Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 5,
    name: 'Speak to the Lapatl chieftain',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Speak to the Lapatl chieftain. Talk to the Lapatl Chieftain north of Jelako Waypoint in Bloodtide Coast after completing the Protect the Lapatl Chieftain from the undead (54) event. If the event is already completed, you can speak to her directly.',
    tip: 'Nearest: Jelako Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 6,
    name: 'Track down the Lorantl hylek',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Track down the Lorantl hylek. Talk to Huitzilin in the Lorantl Grounds cave. The entrance to the cave is underwater due west of where the point of interest is marked on the map.',
    tip: 'Nearest: Firthside Vigil Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 7,
    name: 'Recover the stolen shard from the trolls in Risewild Hills',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Recover the stolen shard from the trolls in Risewild Hills. Enter the troll camp on the hill east of Mudflat Camp in Bloodtide Coast and defeat trolls until the shard drops. Trolls outside the camp can drop the shard too. Drop chance is about 3%.',
    tip: 'Nearest: Remanda Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 8,
    name: "Find Palak's acolyte in Viathan's Arm",
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      "Find Palak's acolyte in Viathan's Arm. Head north and slightly east to the renown heart vendor for Help Matlal collect truffles for her starving tribe (22). While inside the cave, go north, dive underwater, and follow the underwater tunnel towards Togatl Grounds and speak to Hylek Nahualli.",
    tip: 'Nearest: Ireko Tradecamp Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 9,
    name: 'Purchase a set of Dragonfly Steaks from the hylek cook in Michoan Marsh',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Purchase a set of Dragonfly Steaks from the hylek cook in Michoan Marsh. Travel east of Michotl Grounds Waypoint in Metrica Province and complete the renown heart Help the Michotl tribe (11). Then purchase Dragonfly Steaks from the heart vendor Cook Huelic or Michotl Flycook for 7,000 Karma.',
    tip: 'Nearest: Michotl Grounds Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 10,
    name: 'Return to the Togatl chief with the Dragonfly Steaks',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Return to the Togatl chief with the Dragonfly Steaks. Return to Togatl Grounds in Kessex Hills via the underwater tunnel and talk to Chief Tlatoa.',
    tip: 'Nearest: Ireko Tradecamp Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 11,
    name: "Find Palak's acolyte in the Hunting Banks",
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      "Find Palak's acolyte in the Hunting Banks. Speak to Hylek Amini northeast of Eztlitl Grounds Waypoint in Timberline Falls. Unlocks Helping Hylek: Kill Krait.",
    tip: 'Nearest: Eztlitl Grounds Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 12,
    name: 'Defeat krait or the krait witch at Nonmoa Lake',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Defeat krait or the krait witch at Nonmoa Lake. Complete above achievement by defeating 25 krait. Participating in the Defend Chief Eztlitl from the krait (59) event will provide many targets. Alternatively defeating the Champion Krait Witch in the [Group Event] Kill the krait witch (60) event atop the krait fortress completes the objective.',
    tip: 'Nearest: Nonmoa Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 13,
    name: "Find Palak's acolyte in Whitland Flats",
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      "Find Palak's acolyte in Whitland Flats. Travel northeast of Old Sledge Site Waypoint in Mount Maelstrom to Lonatl Grounds and speak to Hylek Tlamatini to receive a Recovered Inquest Note.",
    tip: 'Nearest: Old Sledge Site Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 14,
    name: 'Uncover the shard in the Inquest reactor by solving the zone puzzle',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Uncover the shard in the Inquest reactor by solving the zone puzzle. Travel to the Infinite Coil Reactor and visit the 6 corner Zones in the order hinted in the Recovered Inquest Note (see the Interactive map section for a visual guide): Zone Black (SW) Zone Green (N) Zone Blue (Under Construction) (S) Zone Red (NW) Zone Violet (SE) Zone White (NE) – open the Inquest Chest Each zone gives an attunement effect (starting with Radiance of the Sun God: Zone Black Attunement), visiting a zone out of the order will overwrite it with Radiance of the Sun God: Incorrect Zone Attunement, requiring a restart. Anomaly: The chest may already be available at Zone White without the need to solve the puzzle.',
    tip: 'Nearest: Crucible of Eternity Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 15,
    name: 'Recover the shard stolen by the Keepers of the Elements',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Recover the shard stolen by the Keepers of the Elements. Complete the Hidden Garden jumping puzzle in Mount Maelstrom and open the Sylvan Chest at the end.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 16,
    name: 'Seek out the shaman in Astrozintli Forelands',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Seek out the shaman in Astrozintli Forelands. Travel to Zintl Holy Grounds Waypoint in Sparkfly Fen and speak to Shaman Huelec inside the temple to the northeast. If you helped the hylek during your level 50 Personal story in Chosen of the Sun, you get to skip the steps. You cannot complete this step if the [Group Event] Defend the Zintl Holy Grounds (58) event is active.',
    tip: 'Nearest: Zintl Holy Grounds Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 17,
    name: 'Meditate at the hylek holy site',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Meditate at the hylek holy site. Travel to Judgment Waypoint in Mount Maelstrom, head north until you reach Environmental Activist Jenrys, then use the /sit emote near her. If you\'re in a good spot, a red message will appear in your chat ("You feel a wave of warmth wash over you. Maybe you should sit and reflect for a moment."), and sitting should give you Zintl\'s Warmth. Sit there for approximately 15 seconds. Note: you may need to move around her, and not too near. Keep moving and sitting until you get Zintl\'s Warmth in your status bar. If this doesn\'t work, try logging out to character select and logging back in.',
    tip: 'Nearest: Judgment Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 18,
    name: 'Return to Shaman Huelec',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Return to Shaman Huelec. Return to Zintl Holy Grounds Waypoint in Sparkfly Fen and speak to Shaman Huelec again. You cannot complete this step if the [Group Event] Defend the Zintl Holy Grounds (58) event is active.',
    tip: 'Nearest: Zintl Holy Grounds Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  },
  {
    bit: 19,
    name: 'Return to Palak',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction:
      'Return to Palak. Return to Shaman Palak on the cliff northeast of Hullgarden Pier Waypoint to complete the achievement and receive a chest containing a Gift of the Hylek.',
    tip: 'Nearest: Hullgarden Pier Waypoint.',
    wikiPath: 'Radiance_of_the_Sun_God'
  }
]
