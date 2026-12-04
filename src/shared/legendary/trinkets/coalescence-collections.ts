import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const COALESCENCE_I_UNBRIDLED_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Transcendental Binding',
    iconUrl: `${RENDER}18B70BB6FF63F10BFBBED59ABC6EE0B728DA215D/1894954.png`,
    instruction:
      'Can be placed in the Mystic Forge along with other bookmaking materials to create a Meditation Logbook.',
    wikiPath: 'Transcendental_Binding'
  },
  {
    bit: 1,
    name: 'Transcendental Ink',
    iconUrl: `${RENDER}2895C64093A604644304A5E417D178A57CE73C5A/1894957.png`,
    instruction:
      'Can be placed in the Mystic Forge along with other bookmaking materials to create a Meditation Logbook.',
    wikiPath: 'Transcendental_Ink'
  },
  {
    bit: 2,
    name: 'Transcendental Parchment',
    iconUrl: `${RENDER}AAED450A0B0D5C73762A6390A176A499D1C8079B/1894958.png`,
    instruction:
      'Can be placed in the Mystic Forge along with other bookmaking materials to create a Meditation Logbook.',
    wikiPath: 'Transcendental_Parchment'
  },
  {
    bit: 3,
    name: 'Meditation Logbook',
    iconUrl: `${RENDER}18ADBDA40409481BD43D464DA44CDE1C23CA1C1A/1894953.png`,
    instruction:
      'Used to track calming actions and thoughts. Created by combining Transcendental Ink, Transcendental Binding, Transcendental Parchment and Brandsparks in the Mystic Forge.',
    wikiPath: 'Meditation_Logbook'
  },
  {
    bit: 4,
    name: 'Meditation Log: Crystal Oasis',
    iconUrl: `${RENDER}4138FD4D21A0C6A5751FE3600F331A44C346736D/1894956.png`,
    instruction: '"These bleached bones... A sentinel of Kormir?".',
    wikiPath: 'Meditation_Log:_Crystal_Oasis'
  },
  {
    bit: 5,
    name: 'Meditation Log: Desert Highlands',
    iconUrl: `${RENDER}4138FD4D21A0C6A5751FE3600F331A44C346736D/1894956.png`,
    instruction: 'Falling water echoes over the stones, set by dwarves long forgotten, recently remembered.',
    wikiPath: 'Meditation_Log:_Desert_Highlands'
  },
  {
    bit: 6,
    name: 'Meditation Log: Elon Riverlands',
    iconUrl: `${RENDER}4138FD4D21A0C6A5751FE3600F331A44C346736D/1894956.png`,
    instruction: 'A quiet place for rest in the graveyard of stone, albeit modestly damp.',
    wikiPath: 'Meditation_Log:_Elon_Riverlands'
  },
  {
    bit: 7,
    name: 'Meditation Log: The Desolation',
    iconUrl: `${RENDER}4138FD4D21A0C6A5751FE3600F331A44C346736D/1894956.png`,
    instruction: 'Beware the danger of secrets kept.',
    wikiPath: 'Meditation_Log:_The_Desolation'
  },
  {
    bit: 8,
    name: 'Meditation Log: Domain of Vabbi',
    iconUrl: `${RENDER}4138FD4D21A0C6A5751FE3600F331A44C346736D/1894956.png`,
    instruction: 'Despite the Branding, this city is still an architectural marvel.',
    wikiPath: 'Meditation_Log:_Domain_of_Vabbi'
  },
  {
    bit: 9,
    name: 'Meditation Log: Completed Log',
    iconUrl: `${RENDER}A0240BA62F6F912305F20AD3A407CB12E1F00CDC/1894955.png`,
    instruction: 'Your journey of self has come to an end, for now...',
    wikiPath: 'Meditation_Log:_Completed_Log'
  }
]

export const COALESCENCE_II_THE_GIFT_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Alembic Apparatus',
    iconUrl: `${RENDER}3CF517D9C0CB03C4E279BCD6500C6B1FDE4548A5/2038479.png`,
    instruction:
      'This object seems to have empty sockets at each of its points. The question is, what is meant to go into each of them?',
    wikiPath: 'Alembic_Apparatus'
  },
  {
    bit: 1,
    name: 'Bottle of Rage (Empty)',
    iconUrl: `${RENDER}E69DDDD5679D031E01B0251A0A925B042E08FE2D/2038480.png`,
    instruction:
      'The faintest air of rage clings to this otherwise empty vessel. Interact with the bottles by the eastern Balthazar statue at the Temple of Balthazar in Straits of Devastation.',
    wikiPath: 'Bottle_of_Rage_(Empty)'
  },
  {
    bit: 2,
    name: 'Bottle of Rage (Filled)',
    iconUrl: `${RENDER}C79526E57B1AF293E1AE1E78D9B0CE4A3518275E/2038482.png`,
    instruction:
      "This bottle is hot to the touch, filled with malice and hatred. Filled when approaching the burnt spot in King Joko's Sky Garden in the Domain of Vabbi, where Balthazar was killed.",
    wikiPath: 'Bottle_of_Rage_(Filled)'
  },
  {
    bit: 3,
    name: 'Bottle of Contempt (Empty)',
    iconUrl: `${RENDER}F99ACF0AAA5DE80A923809E1B390221C64735DD0/2038483.png`,
    instruction:
      'You would much rather not be carrying this jar. Interact with the bottles found in a small crevice just northwest of The Cauldron of Searing hero point in Iron Marches. WP Near [Dewclaw Waypoint].',
    wikiPath: 'Bottle_of_Contempt_(Empty)'
  },
  {
    bit: 4,
    name: 'Bottle of Contempt (Filled)',
    iconUrl: `${RENDER}E6CBD62A55050A5C1D0FFF1039056591D2659AAF/2038484.png`,
    instruction:
      'Every moment you possess this jar, you are filled with a nearly overwhelming sense of unease and discomfort. Talk to any Separatist Sympathizer NPC around the Stronghold of Ebonhawke in Fields of Ruin [Hawkgates Waypoint].',
    wikiPath: 'Bottle_of_Contempt_(Filled)'
  },
  {
    bit: 5,
    name: 'Bottle of Surprise (Empty)',
    iconUrl: `${RENDER}E525F0B420BA06C35F083DBABF3A0CFBFB02C995/2038491.png`,
    instruction:
      'This vessel contains the vaguest hints of unpredictability. Interact with the bottles found in the third small chest in the Mythwright Gambit Raid, north of the Mythwright Cauldron Ley Rift. The item is obtainable after beating Qadim.',
    wikiPath: 'Bottle_of_Surprise_(Empty)'
  },
  {
    bit: 6,
    name: 'Bottle of Surprise (Filled)',
    iconUrl: `${RENDER}D27DD64006537367132F7ADF0C03A5FC4656DE26/2038492.png`,
    instruction:
      "There is something curiously and perpetually astounding about this jar. Jump into the Mystic Forge in Lion's Arch.",
    wikiPath: 'Bottle_of_Surprise_(Filled)'
  },
  {
    bit: 7,
    name: 'Bottle of Fear (Empty)',
    iconUrl: `${RENDER}B70FD847E7CA49E05E6C68B390EBF6D271FFB85C/2038493.png`,
    instruction:
      'Holding this empty bottle, you feel slightly uncomfortable, as if something watches you from afar. Interact with the bottles found in front of the broken Dwayna statue slightly south of the Temple of the Ages hero challenge in Queensdale. [Godslost Waypoint].',
    wikiPath: 'Bottle_of_Fear_(Empty)'
  },
  {
    bit: 8,
    name: 'Bottle of Fear (Filled)',
    iconUrl: `${RENDER}5A3422219B6CA5015CCE33C6CA9A64CBBE7206C6/2038494.png`,
    instruction:
      'Every moment you hold this jar, you feel something terrifying stalking behind you. Talk to the Sanctum Librarian in The Dark Library, which can be accessed through the rift at the end of the Tomb of Primeval Kings in Desert Highlands. The rift can only be opened once the player has completed the Open Skies: Sunspear Sanctuary part of the Griffon mount scavenger hunt.',
    wikiPath: 'Bottle_of_Fear_(Filled)'
  },
  {
    bit: 9,
    name: 'Bottle of Anguish (Empty)',
    iconUrl: `${RENDER}46CCE63654640DBAB57C2E0C50BD1104507E31E4/2038481.png`,
    instruction:
      "If not careful, you can spend much longer staring into the open mouth of this empty jar than you had intended. Interact with the bottles found in a bookshelf in the Scarlet's Secret Lair instance that is hidden behind an invisible wall in the caverns below the Durmand Priory (location).",
    wikiPath: 'Bottle_of_Anguish_(Empty)'
  },
  {
    bit: 10,
    name: 'Bottle of Anguish (Filled)',
    iconUrl: `${RENDER}C79526E57B1AF293E1AE1E78D9B0CE4A3518275E/2038482.png`,
    instruction:
      "You feel a tremendous weight holding this vessel one of regret and uncertainty. Use the /kneel emote at the Field of the Fallen point of interest in Lion's Arch.",
    wikiPath: 'Bottle_of_Anguish_(Filled)'
  },
  {
    bit: 11,
    name: 'Bottle of Excitement (Empty)',
    iconUrl: `${RENDER}643F703AA303CD2B58D001C7D7553E34E909FEAE/2038485.png`,
    instruction:
      'You simply cannot wait to find the material that belongs in this jar. Interact with the bottles found on the table just after the Splorg Metamystics Lab south entrance in Metrica Province.',
    wikiPath: 'Bottle_of_Excitement_(Empty)'
  },
  {
    bit: 12,
    name: 'Bottle of Excitement (Filled)',
    iconUrl: `${RENDER}C9E25678A279334B01079FD4B60A40511A085A14/2038486.png`,
    instruction:
      'Your mood is raised significantly thanks to your possession of this jar. Jump into the endlessly looped portal fountain (which keeps teleporting you above it after falling in), in the Fractals of the Mists lobby.',
    wikiPath: 'Bottle_of_Excitement_(Filled)'
  },
  {
    bit: 13,
    name: 'Bottle of Joy (Empty)',
    iconUrl: `${RENDER}CDA70895B421A19BA4A2E2A59DC1C4DD6AD00AE3/2038487.png`,
    instruction:
      "This jar seems to possess the faintest traces of positivity, but is otherwise devoid of contents. Interact with the bottles next to one of the quaggans named Coddler on the ground level of the Coddler's Cove jumping puzzle in Timberline Falls.",
    wikiPath: 'Bottle_of_Joy_(Empty)'
  },
  {
    bit: 14,
    name: 'Bottle of Joy (Filled)',
    iconUrl: `${RENDER}E20C9A635E63E30EE074C20C526FA40A0434DB0D/2038488.png`,
    instruction:
      "Nearly weightless and possessed of some sort of bubbly energy, this jar is very pleasing to hold. Jump into the fountain with the playing Quaggan Hatchlings near the Mystic Plaza Point of Interest in Lion's Arch.",
    wikiPath: 'Bottle_of_Joy_(Filled)'
  },
  {
    bit: 15,
    name: 'Bottle of Shame (Empty)',
    iconUrl: `${RENDER}AADCAD4DDEE17C3134C23A6226782B2D46E521BF/2038489.png`,
    instruction:
      "You cannot help but hide this jar from others. Interact with the bottles found under the table in front of Logan Thackeray inside the Seraph Headquarters instance in Divinity's Reach.",
    wikiPath: 'Bottle_of_Shame_(Empty)'
  },
  {
    bit: 16,
    name: 'Bottle of Shame (Filled)',
    iconUrl: `${RENDER}C75953AC21149C6334D0B5C5D8DFF2EBBD795D58/2038490.png`,
    instruction:
      "You feel strangely guilty possessing this jar, as if a terrible secret weighs on you. Approach the Glint's Lair point of interest in the Desert Highlands.",
    wikiPath: 'Bottle_of_Shame_(Filled)'
  },
  {
    bit: 17,
    name: 'Alchemical Alembic Complete',
    iconUrl: `${RENDER}A4482609A6521FED514EE80A02D71F47D4706606/2038478.png`,
    instruction:
      'Filling the jars has lead to a startling conclusion. Use the Alembic Apparatus item in the Inventory after filling all the bottles.',
    wikiPath: 'Alchemical_Alembic_Complete'
  }
]

export const COALESCENCE_III_CULMINATION_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Twisted Essence of Generosity',
    iconUrl: `${RENDER}0B05E72D0D68934A9EE05CEF02DF5B0892F8DA28/2156011.png`,
    instruction:
      'To exist, we must destroy those around us. To acquire, defeat Cardinal Adina in the Key of Ahdashim raid.',
    wikiPath: 'Twisted_Essence_of_Generosity'
  },
  {
    bit: 1,
    name: 'Twisted Essence of Resolve',
    iconUrl: `${RENDER}0456E34E29B9E0CCE69BF4C5F8763A237DC21A28/2156012.png`,
    instruction: 'Fight every battle. To acquire, defeat Cardinal Sabir in the Key of Ahdashim raid.',
    wikiPath: 'Twisted_Essence_of_Resolve'
  },
  {
    bit: 2,
    name: 'Twisted Essence of Trust',
    iconUrl: `${RENDER}2E3011B3BF0577D4C4E0E1C959CB040AC65E7905/2156013.png`,
    instruction: 'Success is solitary. To acquire, defeat Qadim the Peerless in the Key of Ahdashim raid.',
    wikiPath: 'Twisted_Essence_of_Trust'
  },
  {
    bit: 3,
    name: 'Worn Meditation Logbook',
    iconUrl: `${RENDER}107C3A065BAF7ECB19B8E8B2AC002002A0F150F4/2155814.png`,
    instruction:
      "This book has shared much time with its companion. Talk to Hasara, found hidden in Abaddon's cave in Silent Vale in the Desolation.",
    wikiPath: 'Worn_Meditation_Logbook'
  },
  {
    bit: 4,
    name: 'Purified Essence of Generosity',
    iconUrl: `${RENDER}E9F0E230FBC8BE3AE17E5A91614A0E6AF2FA0608/2156008.png`,
    instruction:
      'The ink on this page glows brightly and reads, "To exist, we must share ourselves with those around us." Go to the Sunspear Sanctuary in Domain of Vabbi and interact with the Strange Energy.',
    wikiPath: 'Purified_Essence_of_Generosity'
  },
  {
    bit: 5,
    name: 'Purified Essence of Resolve',
    iconUrl: `${RENDER}4B07E3C9A09F2FD2060D63753E49E004F2C8ABEB/2156009.png`,
    instruction:
      'The ink on this page glows brightly and reads, "Not every battle must be fought. Not every battle must be won." Go to the Sunspear Sanctuary in Domain of Vabbi and interact with the Strange Energy.',
    wikiPath: 'Purified_Essence_of_Resolve'
  },
  {
    bit: 6,
    name: 'Purified Essence of Trust',
    iconUrl: `${RENDER}20677FF7BB9F606DBB3AE4BDE56F7B51FB1B0E4D/2156010.png`,
    instruction:
      'The ink on this page glows brightly and reads, "One cannot succeed by themselves in this world." Go to the Sunspear Sanctuary in Domain of Vabbi and interact with the Strange Energy.',
    wikiPath: 'Purified_Essence_of_Trust'
  },
  {
    bit: 7,
    name: 'Infused Meditation Log Book',
    iconUrl: `${RENDER}7C173736D160097354EAF91192C866304C38CF06/2155813.png`,
    instruction: 'This book hums as you flip through its pages.',
    wikiPath: 'Infused_Meditation_Log_Book'
  }
]
