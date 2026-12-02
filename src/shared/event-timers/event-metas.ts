import type { EventMeta } from '@shared/event-timers/event-schedule.ts'

/**
 * World bosses and map metas from the wiki's event timer (Widget:Event_timer/data.json, v5.4).
 * Steps are [segment, minutes] from 00:00 UTC: `partial` once, then `pattern` repeated. Some partials run past
 * midnight as display margin for the wiki widget; only the first 24 hours count. Segments missing from `segments`
 * are idle time. Day/night cycles, PvP tournaments and festivals are left out.
 */
export const EVENT_METAS: readonly EventMeta[] = [
  {
    id: 'core-wb',
    category: 'Core Tyria',
    name: 'World bosses',
    isWorldBoss: true,
    segments: {
      1: { name: 'Admiral Taidha Covington', wikiPage: 'Kill_Admiral_Taidha_Covington', chatLink: '[&BKgBAAA=]' },
      2: { name: 'Svanir Shaman Chief', wikiPage: 'Kill_the_Svanir_shaman_chief_to_break_his_control_over_the_ice_elemental', chatLink: '[&BMIDAAA=]' },
      3: { name: 'Megadestroyer', wikiPage: 'Kill_the_megadestroyer_before_it_blows_everyone_up', chatLink: '[&BM0CAAA=]' },
      4: { name: 'Fire Elemental', wikiPage: "Destroy_the_fire_elemental_created_from_chaotic_energy_fusing_with_the_C.L.E.A.N._5000's_energy_core", chatLink: '[&BEcAAAA=]' },
      5: { name: 'The Shatterer', wikiPage: 'Slay_the_Shatterer', chatLink: '[&BE4DAAA=]' },
      6: { name: 'Great Jungle Wurm', wikiPage: 'Defeat_the_great_jungle_wurm', chatLink: '[&BEEFAAA=]' },
      7: { name: 'Modniir Ulgoth', wikiPage: 'Defeat_Ulgoth_the_Modniir_and_his_minions', chatLink: '[&BLAAAAA=]' },
      8: { name: 'Shadow Behemoth', wikiPage: 'Defeat_the_shadow_behemoth', chatLink: '[&BPcAAAA=]' },
      9: { name: 'Claw of Jormag', wikiPage: 'Defeat_the_Claw_of_Jormag', chatLink: '[&BHoCAAA=]' },
      10: { name: 'Golem Mark II', wikiPage: "Defeat_the_Inquest's_golem_Mark_II", chatLink: '[&BNQCAAA=]' }
    },
    partial: [],
    pattern: [[1, 15], [2, 15], [3, 15], [4, 15], [5, 15], [6, 15], [7, 15], [8, 15], [10, 15], [2, 15], [9, 15], [4, 15], [1, 15], [6, 15], [3, 15], [8, 15], [5, 15], [2, 15], [7, 15], [4, 15], [10, 15], [6, 15], [9, 15], [8, 15]]
  },
  {
    id: 'core-hwb',
    category: 'Core Tyria',
    name: 'Hard world bosses',
    isWorldBoss: true,
    segments: {
      1: { name: 'Triple Trouble', wikiPage: 'Triple_Trouble', chatLink: '[&BKoBAAA=]' },
      2: { name: 'Karka Queen', wikiPage: 'Defeat_the_Karka_Queen_threatening_the_settlements', chatLink: '[&BNUGAAA=]' },
      3: { name: 'Tequatl the Sunless', wikiPage: 'Defeat_Tequatl_the_Sunless', chatLink: '[&BNABAAA=]' }
    },
    partial: [[3, 30], [0, 30], [1, 30], [0, 30], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30], [0, 90], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30], [0, 120], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30], [0, 120], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30], [0, 30], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30], [0, 150], [2, 30], [0, 30], [3, 30], [0, 30], [1, 30]],
    pattern: []
  },
  {
    id: 'core-la',
    category: 'Core Tyria',
    name: 'Ley-Line Anomaly',
    isWorldBoss: false,
    segments: {
      1: { name: 'Timberline Falls', wikiPage: 'Defeat_the_Ley-Line_Anomaly_to_disperse_its_destructive_energy_before_it_overloads', chatLink: '[&BEwCAAA=]' },
      2: { name: 'Iron Marches', wikiPage: 'Defeat_the_Ley-Line_Anomaly_to_disperse_its_destructive_energy_before_it_overloads', chatLink: '[&BOcBAAA=]' },
      3: { name: 'Gendarran Fields', wikiPage: 'Defeat_the_Ley-Line_Anomaly_to_disperse_its_destructive_energy_before_it_overloads', chatLink: '[&BOQAAAA=]' }
    },
    partial: [[0, 20], [1, 20], [0, 100], [2, 20], [0, 100], [3, 20]],
    pattern: [[0, 100], [1, 20], [0, 100], [2, 20], [0, 100], [3, 20]]
  },
  {
    id: 'core-in',
    category: 'Core Tyria',
    name: 'Invasions',
    isWorldBoss: false,
    segments: {
      1: { name: 'Awakened Invasion', wikiPage: 'Defeat_the_invading_Awakened' },
      2: { name: "Defeat Scarlet's minions", wikiPage: 'Defeat_the_invading_minions_of_Scarlet_Briar', chatLink: '[&BOQAAAA=]' }
    },
    partial: [[0, 30]],
    pattern: [[1, 15], [0, 15], [2, 15], [0, 15], [1, 15], [0, 45]]
  },
  {
    id: 'core-fi',
    category: 'Core Tyria',
    name: 'Fractal Incursions',
    isWorldBoss: false,
    segments: {
      1: { name: 'Diessa Plateau', wikiPage: 'Defeat_the_enemy_spawned_by_the_fractal_incursion', chatLink: '[&BN0AAAA=]' },
      2: { name: 'Brisban Wildlands', wikiPage: 'Defeat_the_enemy_spawned_by_the_fractal_incursion', chatLink: '[&BHUAAAA=]' },
      3: { name: 'Snowden Drifts', wikiPage: 'Defeat_the_enemy_spawned_by_the_fractal_incursion', chatLink: '[&BLQAAAA=]' },
      4: { name: 'Kessex Hills', wikiPage: 'Defeat_the_enemy_spawned_by_the_fractal_incursion', chatLink: '[&BBIAAAA=]' }
    },
    partial: [],
    pattern: [[4, 15], [0, 45], [1, 15], [0, 45], [2, 15], [0, 45], [3, 15], [0, 45]]
  },
  {
    id: 'lws2-dt',
    category: 'Living World Season 2',
    name: 'Dry Top',
    isWorldBoss: false,
    segments: {
      0: { name: 'Crash Site', wikiPage: 'Crash_Site_(meta_event)' },
      1: { name: 'Sandstorm', wikiPage: 'Sandstorm!', chatLink: '[&BIAHAAA=]' }
    },
    partial: [],
    pattern: [[0, 40], [1, 20]]
  },
  {
    id: 'hot-vb',
    category: 'Heart of Thorns',
    name: 'Verdant Brink',
    isWorldBoss: false,
    segments: {
      0: { name: 'Day: Securing Verdant Brink', wikiPage: 'Securing_Verdant_Brink' },
      1: { name: 'Night: Night and the Enemy', wikiPage: 'Night_and_the_Enemy' },
      2: { name: 'Night Bosses', wikiPage: 'Night_and_the_Enemy', chatLink: '[&BAgIAAA=]' }
    },
    partial: [[1, 10], [2, 20]],
    pattern: [[0, 75], [1, 25], [2, 20]]
  },
  {
    id: 'hot-ab',
    category: 'Heart of Thorns',
    name: 'Auric Basin',
    isWorldBoss: false,
    segments: {
      0: { name: 'Defending Tarir (Pylons)', wikiPage: 'Defending_Tarir', chatLink: '[&BN0HAAA=]' },
      1: { name: 'Challenges', wikiPage: 'Battle_in_Tarir', chatLink: '[&BGwIAAA=]' },
      2: { name: 'Battle in Tarir (Octovine)', wikiPage: 'Battle_in_Tarir', chatLink: '[&BAIIAAA=]' },
      3: { name: 'Reset', wikiPage: "A_Moment's_Rest" }
    },
    partial: [[0, 45], [1, 15], [2, 20], [3, 10]],
    pattern: [[0, 75], [1, 15], [2, 20], [3, 10]]
  },
  {
    id: 'hot-td',
    category: 'Heart of Thorns',
    name: 'Tangled Depths',
    isWorldBoss: false,
    segments: {
      0: { name: 'Advancing Across Tangled Roots (Outposts)', wikiPage: 'Advancing_Across_Tangled_Roots' },
      1: { name: 'Prep', wikiPage: 'King_of_the_Jungle' },
      2: { name: 'King of the Jungle (Chak Gerent)', wikiPage: 'King_of_the_Jungle', chatLink: '[&BPUHAAA=]' }
    },
    partial: [[0, 25], [1, 5], [2, 20]],
    pattern: [[0, 95], [1, 5], [2, 20]]
  },
  {
    id: 'hot-ds',
    category: 'Heart of Thorns',
    name: "Dragon's Stand",
    isWorldBoss: false,
    segments: {
      0: { name: '(continued)', wikiPage: 'Advancing_on_the_Blighting_Towers' },
      1: { name: 'Start advancing on the Blighting Towers', wikiPage: 'Advancing_on_the_Blighting_Towers', chatLink: '[&BBAIAAA=]' }
    },
    partial: [[0, 90]],
    pattern: [[1, 120]]
  },
  {
    id: 'lws3-ld',
    category: 'Living World Season 3',
    name: 'Lake Doric',
    isWorldBoss: false,
    segments: {
      1: { name: "Saidra's Haven", wikiPage: "White_Mantle_Control:_Saidra's_Haven", chatLink: '[&BK0JAAA=]' },
      2: { name: 'New Loamhurst', wikiPage: 'White_Mantle_Control:_New_Loamhurst', chatLink: '[&BLQJAAA=]' },
      3: { name: "Noran's Homestead", wikiPage: "White_Mantle_Control:_Noran's_Homestead", chatLink: '[&BK8JAAA=]' }
    },
    partial: [[2, 30]],
    pattern: [[3, 30], [1, 45], [2, 45]]
  },
  {
    id: 'pof-co',
    category: 'Path of Fire',
    name: 'Crystal Oasis',
    isWorldBoss: false,
    segments: {
      1: { name: 'Rounds 1 to 3', wikiPage: 'Casino_Blitz', chatLink: '[&BLsKAAA=]' },
      2: { name: 'Pinata/Reset', wikiPage: 'Casino_Blitz', chatLink: '[&BLsKAAA=]' }
    },
    partial: [[0, 5], [1, 16], [2, 9]],
    pattern: [[0, 95], [1, 16], [2, 9]]
  },
  {
    id: 'pof-dh',
    category: 'Path of Fire',
    name: 'Desert Highlands',
    isWorldBoss: false,
    segments: {
      1: { name: 'Buried Treasure', wikiPage: 'The_Search_for_Buried_Treasure', chatLink: '[&BGsKAAA=]' }
    },
    partial: [[0, 60], [1, 20]],
    pattern: [[0, 100], [1, 20]]
  },
  {
    id: 'pof-er',
    category: 'Path of Fire',
    name: 'Elon Riverlands',
    isWorldBoss: false,
    segments: {
      1: { name: 'The Path to Ascension: Augury Rock', wikiPage: 'The_Path_to_Ascension', chatLink: '[&BFMKAAA=]' },
      2: { name: 'Doppelganger', wikiPage: 'The_Path_to_Ascension', chatLink: '[&BFMKAAA=]' }
    },
    partial: [[2, 15]],
    pattern: [[0, 75], [1, 25], [2, 20]]
  },
  {
    id: 'pof-td',
    category: 'Path of Fire',
    name: 'The Desolation',
    isWorldBoss: false,
    segments: {
      1: { name: 'Maws of Torment', wikiPage: 'Maws_of_Torment', chatLink: '[&BKMKAAA=]' },
      2: { name: 'Junundu Rising', wikiPage: 'Junundu_Rising', chatLink: '[&BMEKAAA=]' }
    },
    partial: [[0, 30], [2, 20], [0, 10]],
    pattern: [[1, 20], [0, 10], [2, 20], [0, 40], [2, 20], [0, 10]]
  },
  {
    id: 'pof-dv',
    category: 'Path of Fire',
    name: 'Domain of Vabbi',
    isWorldBoss: false,
    segments: {
      1: { name: "Serpents' Ire", wikiPage: "Serpents'_Ire", chatLink: '[&BHQKAAA=]' },
      2: { name: 'Forged with Fire', wikiPage: 'Forged_with_Fire', chatLink: '[&BO0KAAA=]' }
    },
    partial: [[2, 30]],
    pattern: [[1, 30], [2, 30], [0, 30], [2, 30]]
  },
  {
    id: 'lws4-di',
    category: 'Living World Season 4',
    name: 'Domain of Istan',
    isWorldBoss: false,
    segments: {
      1: { name: 'Palawadan', wikiPage: 'Palawadan,_Jewel_of_Istan_(meta_event)', chatLink: '[&BAkLAAA=]' }
    },
    partial: [[1, 15]],
    pattern: [[0, 90], [1, 30]]
  },
  {
    id: 'lws4-jb',
    category: 'Living World Season 4',
    name: 'Jahai Bluffs',
    isWorldBoss: false,
    segments: {
      1: { name: 'Escorts', wikiPage: 'Dangerous_Prey', chatLink: '[&BIMLAAA=]' },
      2: { name: 'Death-Branded Shatterer', wikiPage: 'Destroy_the_Death-Branded_Shatterer', chatLink: '[&BJMLAAA=]' }
    },
    partial: [[0, 60], [1, 15], [2, 15]],
    pattern: [[0, 90], [1, 15], [2, 15]]
  },
  {
    id: 'lws4-tp',
    category: 'Living World Season 4',
    name: 'Thunderhead Peaks',
    isWorldBoss: false,
    segments: {
      1: { name: 'Thunderhead Keep', wikiPage: 'Thunderhead_Keep_(meta_event)', chatLink: '[&BLsLAAA=]' },
      2: { name: 'The Oil Floes', wikiPage: 'The_Oil_Floes', chatLink: '[&BKYLAAA=]' }
    },
    partial: [[1, 5], [0, 40], [2, 15]],
    pattern: [[0, 45], [1, 20], [0, 40], [2, 15]]
  },
  {
    id: 'lws5-gv',
    category: 'The Icebrood Saga',
    name: 'Grothmar Valley',
    isWorldBoss: false,
    segments: {
      1: { name: 'Effigy', wikiPage: 'Ceremony_of_the_Sacred_Flame', chatLink: '[&BA4MAAA=]' },
      2: { name: 'Doomlore Shrine', wikiPage: 'The_Haunting_of_Doomlore_Shrine', chatLink: '[&BA4MAAA=]' },
      3: { name: 'Ooze Pits', wikiPage: 'The_Ooze_Pit_Trials', chatLink: '[&BPgLAAA=]' },
      4: { name: 'Metal Concert', wikiPage: 'A_Concert_for_the_Ages', chatLink: '[&BPgLAAA=]' }
    },
    partial: [[0, 10]],
    pattern: [[1, 15], [0, 13], [2, 22], [0, 5], [3, 20], [0, 15], [4, 15], [0, 15]]
  },
  {
    id: 'lws5-bm',
    category: 'The Icebrood Saga',
    name: 'Bjora Marches',
    isWorldBoss: false,
    segments: {
      1: { name: 'Drakkar and Spirits of the Wild', wikiPage: 'Champion_of_the_Ice_Dragon', chatLink: '[&BDkMAAA=]' },
      2: { name: "Defend Jora's Keep", wikiPage: 'Storms_of_Winter', chatLink: '[&BCcMAAA=]' },
      3: { name: 'Shards and Construct', wikiPage: 'Storms_of_Winter', chatLink: '[&BCcMAAA=]' },
      4: { name: 'Icebrood Champions', wikiPage: 'Storms_of_Winter', chatLink: '[&BCcMAAA=]' }
    },
    partial: [[3, 5], [4, 15]],
    pattern: [[0, 45], [1, 35], [0, 5], [2, 15], [3, 5], [4, 15]]
  },
  {
    id: 'eod-sp',
    category: 'End of Dragons',
    name: 'Seitung Province',
    isWorldBoss: false,
    segments: {
      1: { name: 'Aetherblade Assault', wikiPage: 'Aetherblade_Assault', chatLink: '[&BGUNAAA=]' }
    },
    partial: [[0, 90]],
    pattern: [[1, 30], [0, 90]]
  },
  {
    id: 'eod-nkc',
    category: 'End of Dragons',
    name: 'New Kaineng City',
    isWorldBoss: false,
    segments: {
      1: { name: 'Kaineng Blackout', wikiPage: 'Kaineng_Blackout', chatLink: '[&BBkNAAA=]' }
    },
    partial: [],
    pattern: [[1, 40], [0, 80]]
  },
  {
    id: 'eod-ew',
    category: 'End of Dragons',
    name: 'The Echovald Wilds',
    isWorldBoss: false,
    segments: {
      1: { name: 'Gang War', wikiPage: 'The_Gang_War_of_Echovald', chatLink: '[&BMwMAAA=]' },
      2: { name: 'Aspenwood', wikiPage: 'Use_the_siege_turtles_to_destroy_the_shield_generators_as_you_fight_through_the_fort', chatLink: '[&BPkMAAA=]' }
    },
    partial: [],
    pattern: [[0, 30], [1, 35], [0, 35], [2, 20]]
  },
  {
    id: 'eod-de',
    category: 'End of Dragons',
    name: "Dragon's End",
    isWorldBoss: false,
    segments: {
      1: { name: 'Preparations', wikiPage: 'Preparations', chatLink: '[&BKIMAAA=]' },
      2: { name: 'Jade Maw', wikiPage: 'Defeat_the_Void-corrupted_Jade_Maw', chatLink: '[&BKIMAAA=]' },
      3: { name: 'The Battle for the Jade Sea', wikiPage: 'The_Battle_for_the_Jade_Sea', chatLink: '[&BKIMAAA=]' }
    },
    partial: [],
    pattern: [[1, 5], [2, 8], [1, 32], [2, 8], [1, 7], [3, 60]]
  },
  {
    id: 'soto-sa',
    category: 'Secrets of the Obscure',
    name: 'Skywatch Archipelago',
    isWorldBoss: false,
    segments: {
      1: { name: "Unlocking the Wizard's Tower", wikiPage: "Unlocking_the_Wizard's_Tower", chatLink: '[&BL4NAAA=]' }
    },
    partial: [[0, 60]],
    pattern: [[1, 25], [0, 95]]
  },
  {
    id: 'soto-wt',
    category: 'Secrets of the Obscure',
    name: "Wizard's Tower",
    isWorldBoss: false,
    segments: {
      1: { name: 'Target Practice', wikiPage: "Skyscale_Target_Practice_in_the_Wizard's_Tower", chatLink: '[&BB8OAAA=]' },
      2: { name: 'Fly by Night', wikiPage: "Wizard's_Tower:_Fly_by_Night", chatLink: '[&BB8OAAA=]' },
      3: { name: 'Target Practice & Fly by Night', wikiPage: 'Adventure#Secrets_of_the_Obscure', chatLink: '[&BB8OAAA=]' }
    },
    partial: [[2, 20], [0, 40]],
    pattern: [[1, 40], [3, 15], [2, 25], [0, 40]]
  },
  {
    id: 'soto-am',
    category: 'Secrets of the Obscure',
    name: 'Amnytas',
    isWorldBoss: false,
    segments: {
      1: { name: 'Defense of Amnytas', wikiPage: 'The_Defense_of_Amnytas', chatLink: '[&BDQOAAA=]' }
    },
    partial: [],
    pattern: [[1, 25], [0, 95]]
  },
  {
    id: 'jw-js',
    category: 'Janthir Wilds',
    name: 'Janthir Syntri',
    isWorldBoss: false,
    segments: {
      1: { name: 'Of Mists and Monsters', wikiPage: 'Of_Mists_and_Monsters', chatLink: '[&BCoPAAA=]' }
    },
    partial: [[0, 30]],
    pattern: [[1, 25], [0, 95]]
  },
  {
    id: 'jw-bn',
    category: 'Janthir Wilds',
    name: 'Bava Nisos',
    isWorldBoss: false,
    segments: {
      1: { name: 'A Titanic Voyage', wikiPage: 'A_Titanic_Voyage', chatLink: '[&BGEPAAA=]' }
    },
    partial: [[0, 80]],
    pattern: [[1, 25], [0, 95]]
  },
  {
    id: 'voe-ss',
    category: 'Visions of Eternity',
    name: 'Shipwreck Strand',
    isWorldBoss: false,
    segments: {
      1: { name: 'Hammerhart Rumble!', wikiPage: 'Hammerhart_Rumble!', chatLink: '[&BJEPAAA=]' }
    },
    partial: [[0, 40]],
    pattern: [[1, 20], [0, 100]]
  },
  {
    id: 'voe-sw',
    category: 'Visions of Eternity',
    name: 'Starlit Weald',
    isWorldBoss: false,
    segments: {
      1: { name: 'Secrets of the Weald', wikiPage: 'Secrets_of_the_Weald', chatLink: '[&BJ4PAAA=]' }
    },
    partial: [[1, 15], [0, 85]],
    pattern: [[1, 35], [0, 85]]
  },
  {
    id: 'voe-eg',
    category: 'Visions of Eternity',
    name: "Eternity's Garden",
    isWorldBoss: false,
    segments: {
      1: { name: 'Shackles of the Ancients', wikiPage: 'Shackles_of_the_Ancients', chatLink: '[&BPwPAAA=]' }
    },
    partial: [[0, 75]],
    pattern: [[1, 25], [0, 95]]
  },
  {
    id: 'voe-lh',
    category: 'Visions of Eternity',
    name: 'Leyspring Hollows',
    isWorldBoss: false,
    segments: {
      1: { name: 'Depths of Cruelty', wikiPage: 'Depths_of_Cruelty', chatLink: '[&BDYQAAA=]' }
    },
    partial: [[0, 120]],
    pattern: [[1, 30], [0, 150]]
  },
  {
    id: 'public-eotn',
    category: 'Public Instances',
    name: 'Eye of the North',
    isWorldBoss: false,
    segments: {
      1: { name: 'Twisted Marionette', wikiPage: 'The_Twisted_Marionette', chatLink: '[&BAkMAAA=]' },
      2: { name: "Battle For Lion's Arch", wikiPage: "The_Battle_For_Lion's_Arch", chatLink: '[&BAkMAAA=]' },
      3: { name: 'Dragonstorm', wikiPage: 'Dragonstorm', chatLink: '[&BAkMAAA=]' },
      4: { name: 'Tower of Nightmares', wikiPage: 'The_Tower_of_Nightmares_(meta_event)', chatLink: '[&BAkMAAA=]' }
    },
    partial: [],
    pattern: [[1, 20], [0, 10], [2, 15], [0, 15], [3, 20], [0, 10], [4, 15], [0, 15]]
  },
  {
    id: 'public-con',
    category: 'Public Instances',
    name: 'Convergence',
    isWorldBoss: false,
    segments: {
      1: { name: 'Mount Balrior', wikiPage: 'Convergence:_Mount_Balrior', chatLink: '[&BK4OAAA=]' },
      2: { name: 'Outer Nayos', wikiPage: 'Convergence:_Outer_Nayos', chatLink: '[&BB8OAAA=]' },
      3: { name: 'Nexus of Eternity', wikiPage: 'Convergence:_Nexus_of_Eternity', chatLink: '[&BB8QAAA=]' }
    },
    partial: [],
    pattern: [[1, 10], [0, 50], [3, 10], [0, 20], [2, 10], [0, 80]]
  }
]
