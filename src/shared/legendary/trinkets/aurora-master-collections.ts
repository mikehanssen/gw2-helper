import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'
const WIKI_IMAGES = 'https://wiki.guildwars2.com/images/'

export const BLOODSTONE_FEN_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Bloodstone Crown',
    iconUrl: `${RENDER}3560EDB5DC049FABA50EA580AE690EE5F1ADA648/1465571.png`,
    instruction:
      'Complete Out of the Shadows Mastery. Alternatively, complete the Bloodstone Fen Reward Track or Living World Season 3 Reward Track and choose this item.',
    wikiPath: 'Bloodstone_Crown_(heavy_skin)'
  },
  {
    bit: 1,
    name: 'Bloodstone Chip',
    iconUrl: `${RENDER}4EE323042E5008D64834495E31785C026C079795/1729297.png`,
    instruction: 'Mined from bloodstone crystals.',
    wikiPath: 'Bloodstone_Chip'
  },
  {
    bit: 2,
    name: "Hablion's Dignity",
    iconUrl: `${RENDER}B3EA699F757EADC29126D20ED033B55BED300622/1729321.png`,
    instruction: 'Obtained after defeating ghostly Justiciar Hablion.',
    wikiPath: "Hablion's_Dignity"
  },
  {
    bit: 3,
    name: 'White Mantle Crest',
    iconUrl: `${RENDER}3E46C6B199A956D2DBA9C7E2092DA7BE51AF2CDB/1729372.png`,
    instruction: 'Dropped by White Mantle in Bloodstone Fen.',
    wikiPath: 'White_Mantle_Crest'
  },
  {
    bit: 4,
    name: 'Jade Core',
    iconUrl: `${RENDER}03E029A395CF20EC45A06EFA63070A7364D6C6AA/1729329.png`,
    instruction: 'Dropped by jade constructs in Bloodstone Fen.',
    wikiPath: 'Jade_Core'
  },
  {
    bit: 5,
    name: 'Aged Ectoplasm',
    iconUrl: `${RENDER}735FD5059B1EDE0805E7F8B9EE22D0687D4BB71C/1729289.png`,
    instruction: 'Dropped by ghosts in Bloodstone Fen.',
    wikiPath: 'Aged_Ectoplasm'
  },
  {
    bit: 6,
    name: 'Living Bloodstone',
    iconUrl: `${RENDER}06641FF8E0AC0CBB79B972F4D2351F4DDA6F7A5F/1729333.png`,
    instruction: 'Dropped by bloodstone elementals in Bloodstone Fen.',
    wikiPath: 'Living_Bloodstone'
  },
  {
    bit: 7,
    name: 'Pristine Blood Ruby',
    iconUrl: `${RENDER}1441D94A44BC01D1A34BD7635876DB4E1094FC1A/1729347.png`,
    instruction: 'Sold by Natto in Bloodstone Fen.',
    wikiPath: 'Pristine_Blood_Ruby'
  },
  {
    bit: 8,
    name: 'Strange Residue',
    iconUrl: `${RENDER}0D24499DDD0BEC0499E966CF5320DA69D2349B02/1729365.png`,
    instruction: 'Gathered from unbound magic nodes in Bloodstone Fen.',
    wikiPath: 'Strange_Residue'
  },
  {
    bit: 9,
    name: 'Aerial Assault',
    iconUrl: `${RENDER}9AA9782F95C610A74ABC071204AE2F5D40F9D11E/1729304.png`,
    instruction: 'Obtained by killing enemies with gliding skills in Bloodstone Fen.',
    wikiPath: 'Aerial_Assault'
  },
  {
    bit: 10,
    name: 'Rift Residue',
    iconUrl: `${RENDER}674AE74F2CE252665D075ABC6423370898DE6E14/1729351.png`,
    instruction: 'Dropped from enemies near unstable rifts.',
    wikiPath: 'Rift_Residue'
  },
  {
    bit: 11,
    name: 'Shattered Guardian Binding',
    iconUrl: `${RENDER}F9A5A34C3DCFEEEA43DB55024A9EB2D1C9E02C05/1729357.png`,
    instruction: 'Obtained after defeating the Unbound Guardian.',
    wikiPath: 'Shattered_Guardian_Binding'
  }
]

export const EMBER_BAY_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Dragonscale Epaulets',
    iconUrl: `${RENDER}2E0803E00A5C6229D0C697FFAAA609B2D03FE4C2/1493904.png`,
    instruction:
      'Complete Rising Flames Mastery. Alternatively, complete the Ember Bay Reward Track or Living World Season 3 Reward Track and choose this item.',
    wikiPath: 'Heavy_Dragonscale_Epaulets_(skin)'
  },
  {
    bit: 1,
    name: 'Petrified Burl',
    iconUrl: `${RENDER}E4BD4DCBA443421D3FB1E07A30D13AFB24766E74/1729342.png`,
    instruction: 'Gathered from petrified stumps.',
    wikiPath: 'Petrified_Burl'
  },
  {
    bit: 2,
    name: 'Pyroclastic Core',
    iconUrl: `${RENDER}08E7200A7B49135190A1013D6CF7053869651E2B/1729349.png`,
    instruction: 'Obtained after defeating the pyroclastic jade construct.',
    wikiPath: 'Pyroclastic_Core'
  },
  {
    bit: 3,
    name: 'Flask of Tears',
    iconUrl: `${RENDER}68DE23B7583039594F4437183604E1CD563B76A9/1729311.png`,
    instruction: 'Obtained from the Chalice of Tears jumping puzzle.',
    wikiPath: 'Flask_of_Tears'
  },
  {
    bit: 4,
    name: 'Friend of the Circus',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Win the favor of the circus in Ember Bay.',
    wikiPath: 'Friend_of_the_Circus'
  },
  {
    bit: 5,
    name: 'Friend of the Researchers',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Assist the asuran researchers in Ember Bay.',
    wikiPath: 'Friend_of_the_Researchers'
  },
  {
    bit: 6,
    name: 'Friend of the Skritt',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help the skritt encampment in Ember Bay.',
    wikiPath: 'Friend_of_the_Skritt'
  },
  {
    bit: 7,
    name: 'Friend of Science',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Assist Scientist Vratt in Ember Bay.',
    wikiPath: 'Friend_of_Science'
  },
  {
    bit: 8,
    name: 'Mursaat Investigator',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Investigate the mursaat fortress in Ember Bay.',
    wikiPath: 'Mursaat_Investigator'
  },
  {
    bit: 9,
    name: 'Shiny Rock',
    iconUrl: `${RENDER}AD42A59C17020D5F6BA31FF40C5F394C445E9857/1729346.png`,
    instruction: 'Hidden in skritt stashes.',
    wikiPath: 'Shiny_Rock'
  },
  {
    bit: 10,
    name: 'Tarnished Coin',
    iconUrl: `${RENDER}6EB603E06BA9FB03FD6EB208DC7A9990CC03C12D/1729368.png`,
    instruction: "Assist in Skrilla's treasure hunt.",
    wikiPath: 'Tarnished_Coin'
  },
  {
    bit: 11,
    name: 'Volcanic Scale',
    iconUrl: `${RENDER}5ABE62E05552AA117991DB08EB4B5DD5F207130A/1729371.png`,
    instruction: 'Obtained after defeating Vermignus.',
    wikiPath: 'Volcanic_Scale'
  },
  {
    bit: 12,
    name: 'Bottle of Skritt Spirits',
    iconUrl: `${RENDER}AD9247A55E4E6A295151F6732E5C1A77901E14AA/62768.png`,
    instruction: 'Dropped by Pirate Captain Huuhes.',
    wikiPath: 'Bottle_of_Skritt_Spirits'
  },
  {
    bit: 13,
    name: 'Slubling Tail',
    iconUrl: `${RENDER}9880B9080717E3780F6E31470601B7CA03EBCCE7/1729359.png`,
    instruction: 'Obtained after defeating the sloth queen.',
    wikiPath: 'Slubling_Tail'
  },
  {
    bit: 14,
    name: 'Molten Domination',
    iconUrl: `${RENDER}D04FA8E4B3D6611BFE6F58F54FB6DD676AD757E3/1729336.png`,
    instruction: 'Obtained after defeating the molten dominator.',
    wikiPath: 'Molten_Domination'
  }
]

export const BITTERFROST_FRONTIER_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Glacial Gauntlets',
    iconUrl: `${RENDER}0F2966D937C4C60D2F6F1A295F24554AE4587C76/1601613.png`,
    instruction: 'Complete "A Crack in the Ice" Mastery.',
    wikiPath: 'Heavy_Glacial_Gauntlets_(skin)'
  },
  {
    bit: 1,
    name: 'Plump Winterberry',
    iconUrl: `${RENDER}B4D7020115F71101DE6303F0F7BC93381B5A070E/1729343.png`,
    instruction: 'Gathered from winterberry nodes.',
    wikiPath: 'Plump_Winterberry'
  },
  {
    bit: 2,
    name: 'Frozen Winterberry',
    iconUrl: `${RENDER}735FD5059B1EDE0805E7F8B9EE22D0687D4BB71C/1729289.png`,
    instruction: 'Found in icebound chests.',
    wikiPath: 'Frozen_Winterberry'
  },
  {
    bit: 3,
    name: 'Friend of the Grawl',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Keep the grawl busy in Bitterfrost Frontier.',
    wikiPath: 'Friend_of_the_Grawl'
  },
  {
    bit: 4,
    name: 'Protector of Griffons',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help protect the endangered snow griffons in Bitterfrost Frontier.',
    wikiPath: 'Protector_of_Griffons'
  },
  {
    bit: 5,
    name: 'Friend of Quaggans',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help the quaggan farmers harvest food in Bitterfrost Frontier.',
    wikiPath: 'Friend_of_Quaggans'
  },
  {
    bit: 6,
    name: 'Enemy of the Svanir',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Disrupt the Svanir in Bitterfrost Frontier.',
    wikiPath: 'Enemy_of_the_Svanir'
  },
  {
    bit: 7,
    name: 'Mini Aurene',
    iconUrl: `${RENDER}3359C5F30AE534F513ABF603023194F0E703D2C3/1601469.png`,
    instruction: 'Complete the Gift of Aurene collection.',
    wikiPath: 'Mini_Aurene'
  },
  {
    bit: 8,
    name: 'Corrupted Griffon Talon',
    iconUrl: `${RENDER}0502C3FFED0872C41017DFDF44D361CBB04E18AC/1729302.png`,
    instruction: 'Dropped by the corrupted griffon in Bitterfrost Frontier.',
    wikiPath: 'Corrupted_Griffon_Talon'
  },
  {
    bit: 9,
    name: 'Corrupted Wolfmaster Whistle',
    iconUrl: `${RENDER}05DF6D3FA632F2BFC9E6686DBF1402A390295A68/1729373.png`,
    instruction: 'Dropped by the corrupted wolfmaster in Bitterfrost Frontier.',
    wikiPath: 'Corrupted_Wolfmaster_Whistle'
  },
  {
    bit: 10,
    name: 'Icebrood Goliath Sinew',
    iconUrl: `${RENDER}AF2F72E651E1385FB30F64A02F2D0CB956FBA3E7/1729324.png`,
    instruction: 'Dropped by the champion icebrood goliath in Bitterfrost Frontier.',
    wikiPath: 'Icebrood_Goliath_Sinew'
  },
  {
    bit: 11,
    name: 'Icebrood Norn Pauldrons',
    iconUrl: `${RENDER}B026A396D52240CC450E5F12C8779BB492CFE274/1729325.png`,
    instruction: 'Dropped by the champion icebrood norn in Bitterfrost Frontier.',
    wikiPath: 'Icebrood_Norn_Pauldrons'
  },
  {
    bit: 12,
    name: 'Icebrood Troll Tooth',
    iconUrl: `${RENDER}009FAEEBC8C0A693390DF8EA3FAC5B7D1618ACD8/1729326.png`,
    instruction: 'Dropped by the champion icebrood troll in Bitterfrost Frontier.',
    wikiPath: 'Icebrood_Troll_Tooth'
  },
  {
    bit: 13,
    name: 'Crystallized Suet',
    iconUrl: `${RENDER}43CAF4FF49A6AB4E1545DC0B53B40DB5BFA2EA5F/1729305.png`,
    instruction: 'Found in chests inside the Bitter Cold in Bitterfrost Frontier.',
    wikiPath: 'Crystallized_Suet'
  }
]

export const LAKE_DORIC_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'White Mantle Elite Guard Mask',
    iconUrl: `${RENDER}780A12759801FD3EE23077D19E6DF33CC3A3D755/1634560.png`,
    instruction:
      'Complete Head of the Snake Mastery. Alternatively, complete the Lake Doric Reward Track or Living World Season 3 Reward Track and choose this item.',
    wikiPath: 'White_Mantle_Elite_Guard_Mask_(heavy_skin)'
  },
  {
    bit: 1,
    name: 'Sparking Jade Shard',
    iconUrl: `${RENDER}C618FFF00879F21E64370AFCC897DC3804040F33/1729361.png`,
    instruction: 'Gathered from jade fragments in Lake Doric.',
    wikiPath: 'Sparking_Jade_Shard'
  },
  {
    bit: 2,
    name: 'Frontline Defender',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Aid the frontline defense of Doric's Landing in Lake Doric.",
    wikiPath: 'Frontline_Defender'
  },
  {
    bit: 3,
    name: 'Fort Evennia Infiltrator',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Disrupt White Mantle forces occupying Fort Evennia in Lake Doric.',
    wikiPath: 'Fort_Evennia_Infiltrator'
  },
  {
    bit: 4,
    name: 'Friend of Noran',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help Noran around the Harvest Cascades in Lake Doric.',
    wikiPath: 'Friend_of_Noran'
  },
  {
    bit: 5,
    name: 'Friend of Cin Fursarai',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help Cin Fursarai around the Lakeside Bazaar in Lake Doric.',
    wikiPath: 'Friend_of_Cin_Fursarai'
  },
  {
    bit: 6,
    name: 'Friend of New Loamhurst',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Restore normalcy in New Loamhurst in Lake Doric.',
    wikiPath: 'Friend_of_New_Loamhurst'
  },
  {
    bit: 7,
    name: "Friend of Saidra's Haven",
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Help restore life to Saidra's Haven in Lake Doric.",
    wikiPath: "Friend_of_Saidra's_Haven"
  },
  {
    bit: 8,
    name: 'Bloodstone-Warped Hoof',
    iconUrl: `${RENDER}D4C0184366C27C7C5772FDB6ED32C431DB460A0A/1729300.png`,
    instruction: 'Dropped by bloodstone-crazed centaurs.',
    wikiPath: 'Bloodstone-Warped_Hoof'
  },
  {
    bit: 9,
    name: "Immelhoof's Heart",
    iconUrl: `${RENDER}D2D16CF80257B29D0140E836B2E91926322CD7D5/1729328.png`,
    instruction: 'Obtained after defeating Siegemaster Immelhoof in Lake Doric.',
    wikiPath: "Immelhoof's_Heart"
  },
  {
    bit: 10,
    name: "Noran's Survival Kit",
    iconUrl: `${RENDER}0D2D7ACC114006973DA5DBF30E9E6F905D2E2BE7/1729337.png`,
    instruction: "Obtained from Noran's Safe Room in Lake Doric.",
    wikiPath: "Noran's_Survival_Kit"
  },
  {
    bit: 11,
    name: 'Jade Cannon Controller',
    iconUrl: `${RENDER}0C13D66E1480D2C5727444357F1C4002CFE860AD/1729330.png`,
    instruction: 'Dropped by White Mantle defending jade cannons in Lake Doric.',
    wikiPath: 'Jade_Cannon_Controller'
  },
  {
    bit: 12,
    name: 'Pristine White Mantle',
    iconUrl: `${RENDER}02720109EBCCEAFA4D3EABEC23314C6694E524F4/1729348.png`,
    instruction: 'Dropped by White Mantle enemies in Lake Doric.',
    wikiPath: 'Pristine_White_Mantle'
  },
  {
    bit: 13,
    name: 'Seraph Protector',
    iconUrl: `${RENDER}48704E4F280815C824D7467BF2CBFB79E75CFDDB/1634181.png`,
    instruction: "Bought from Lieutenant Bran in Doric's Landing.",
    wikiPath: 'Seraph_Protector'
  },
  {
    bit: 14,
    name: "Bloodstone Savant's Staff",
    iconUrl: `${RENDER}7D40772ABD0C97C45A74FC9B5A610CB1EE5D1D52/1634201.png`,
    instruction: 'Bought from Exemplar Ylan in Fort Evennia.',
    wikiPath: "Bloodstone_Savant's_Staff"
  },
  {
    bit: 15,
    name: 'Ebon Vanguard Badge',
    iconUrl: `${RENDER}B8CD92E1624F5CC49465E52857FA53640FAC6A68/1729308.png`,
    instruction: 'Found near the graves of the Ebon Vanguard soldiers.',
    wikiPath: 'Ebon_Vanguard_Badge'
  }
]

export const DRACONIS_MONS_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Houndskin Mantle',
    iconUrl: `${RENDER}4DBF06B406B1EE77D9294A542E0A43D596E048EA/1676970.png`,
    instruction:
      'Complete Flashpoint Mastery. Alternatively, complete the Draconis Mons Reward Track or Living World Season 3 Reward Track and choose this item.',
    wikiPath: 'Heavy_Houndskin_Mantle_(skin)'
  },
  {
    bit: 1,
    name: "The Wayfarer's Henge",
    iconUrl: `${RENDER}59D2F02671BB47A0566F524909EBC353DD450208/1676533.png`,
    instruction: "Complete the Wayfarer's Henge achievement.",
    wikiPath: "The_Wayfarer's_Henge_(skin)"
  },
  {
    bit: 2,
    name: 'Scouting Party Supporter',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help the scouting party in Draconis Mons.',
    wikiPath: 'Scouting_Party_Supporter'
  },
  {
    bit: 3,
    name: 'Fiery Liberator',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Help the prisoners in Draconis Mons.',
    wikiPath: 'Fiery_Liberator'
  },
  {
    bit: 4,
    name: 'Enemy of the Inquest',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Infiltrate the inquest in Draconis Mons.',
    wikiPath: 'Enemy_of_the_Inquest'
  },
  {
    bit: 5,
    name: 'Friend of Golems',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: 'Assist the ancient golems in Draconis Mons.',
    wikiPath: 'Friend_of_Golems'
  },
  {
    bit: 6,
    name: 'Searing Ascender',
    iconUrl: `${RENDER}CDAA19FA1A301F67D63E01C3B701B8D3BF0D583B/1729355.png`,
    instruction: 'Complete the Searing Ascent in Draconis Mons.',
    wikiPath: 'Searing_Ascender'
  },
  {
    bit: 7,
    name: 'Ancient Asuran Wrench',
    iconUrl: `${RENDER}6E3839FC80A5250229FD4AD6E2F0C359B8C0CCAB/1729291.png`,
    instruction: 'Defeat the devourer champion, located inside Burial Chamber in Draconis Mons.',
    wikiPath: 'Ancient_Asuran_Wrench'
  },
  {
    bit: 8,
    name: 'Depleted Power Source',
    iconUrl: `${RENDER}E43D02A100ED07911AE7B0CE5C790E42D6B7D4BC/1729306.png`,
    instruction: "Found in Zinn's stashes in Draconis Mons.",
    wikiPath: 'Depleted_Power_Source'
  },
  {
    bit: 9,
    name: 'Ignis Heart',
    iconUrl: `${RENDER}705E80C6F44B0BA503626B046398A0ED9BF6C774/1729327.png`,
    instruction: 'Obtained after defeating the legendary destroyer Ignis in Draconis Mons.',
    wikiPath: 'Ignis_Heart'
  },
  {
    bit: 10,
    name: 'Aestus Heart',
    iconUrl: `${RENDER}427C9880515F3C64AC471DBB67730EA82DE237C1/1729288.png`,
    instruction: 'Obtained after defeating the legendary destroyer Aestus in Draconis Mons.',
    wikiPath: 'Aestus_Heart'
  },
  {
    bit: 11,
    name: 'Bloodstone-Charged Lava Wurm Scale',
    iconUrl: `${RENDER}7CE6C115AFD558071AEA16EF7B2BB9F5AFC53F5F/1729296.png`,
    instruction: 'Obtained after defeating the bloodstone-charged lava wurm in Draconis Mons.',
    wikiPath: 'Bloodstone-Charged_Lava_Wurm_Scale'
  },
  {
    bit: 12,
    name: 'Spirit Bough',
    iconUrl: `${RENDER}9C4034B536AE95D516A79666AE16B71E05133604/1729363.png`,
    instruction: 'Obtained after defeating the greater spirit of nature in Draconis Mons.',
    wikiPath: 'Spirit_Bough'
  },
  {
    bit: 13,
    name: 'Albino Orchid Blossom',
    iconUrl: `${RENDER}584F78AA0F69260CB0176FF6B27F4BF5014977FC/1729290.png`,
    instruction: 'Gathered from primordial orchids in Draconis Mons.',
    wikiPath: 'Albino_Orchid_Blossom'
  }
]

export const SIRENS_LANDING_MASTER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Mursaat Brogans',
    iconUrl: `${RENDER}0FBB18060B56F7BD20AE71AB9E28709ECDFA6513/1730026.png`,
    instruction:
      "Complete One Path Ends Mastery. Alternatively, complete the Siren's Landing Reward Track or Living World Season 3 Reward Track and choose this item.",
    wikiPath: 'Heavy_Mursaat_Brogans_(skin)'
  },
  {
    bit: 1,
    name: 'Supporter of the Gods',
    iconUrl: `${WIKI_IMAGES}7/7b/Supporter_of_the_Gods.png`,
    instruction: "Purchase a god's relic backpack in Siren's Landing.",
    wikiPath: 'Supporter_of_the_Gods'
  },
  {
    bit: 2,
    name: 'Favor of Dwayna',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Free the magic flow in Dwayna's reliquary in Siren's Landing.",
    wikiPath: 'Favor_of_Dwayna'
  },
  {
    bit: 3,
    name: 'Favor of Balthazar',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Free the magic flow in Balthazar's reliquary in Siren's Landing.",
    wikiPath: 'Favor_of_Balthazar'
  },
  {
    bit: 4,
    name: 'Favor of Grenth',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Free the magic flow in Grenth's reliquary in Siren's Landing.",
    wikiPath: 'Favor_of_Grenth'
  },
  {
    bit: 5,
    name: 'Favor of Melandru',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Free the magic flow in Melandru's reliquary in Siren's Landing.",
    wikiPath: 'Favor_of_Melandru'
  },
  {
    bit: 6,
    name: 'Favor of Lyssa',
    iconUrl: `${RENDER}770FDB059231D67599B8DEBB49B3B8654291C9CA/1729312.png`,
    instruction: "Free the magic flow in Lyssa's reliquary in Siren's Landing.",
    wikiPath: 'Favor_of_Lyssa'
  },
  {
    bit: 7,
    name: 'Ancient Cipher',
    iconUrl: `${WIKI_IMAGES}d/d6/Ancient_Cipher.png`,
    instruction: "Obtained from chests inside Abaddon's Reliquary.",
    wikiPath: 'Ancient_Cipher'
  },
  {
    bit: 8,
    name: 'Unchained Heart',
    iconUrl: `${RENDER}3064C3C33F655066E8D6CBC1D2DE979B9B90043A/1729369.png`,
    instruction: "Obtained after defeating the unchained wyvern in Siren's Landing.",
    wikiPath: 'Unchained_Heart'
  },
  {
    bit: 9,
    name: 'Horrid Residue',
    iconUrl: `${RENDER}0FF376A343B6460EB15A5FC5A0624FA52AE7D938/1729323.png`,
    instruction: "Obtained after defeating the horrid illusion in Siren's Landing.",
    wikiPath: 'Horrid_Residue'
  },
  {
    bit: 10,
    name: 'Colossal Brazier',
    iconUrl: `${RENDER}CC6E2630565C1511A4BB92C3446A6C20044A310C/1729301.png`,
    instruction: "Ascend the Arm of Abaddon in Siren's Landing.",
    wikiPath: 'Colossal_Brazier'
  },
  {
    bit: 11,
    name: 'Orrian Nacre',
    iconUrl: `${RENDER}159AF2705EA6DCADB1BDBB913E046A25087B9118/1729339.png`,
    instruction: "Gathered from Orrian oysters in Siren's Landing.",
    wikiPath: 'Orrian_Nacre'
  },
  {
    bit: 12,
    name: 'Orrian Gorilla Sinew',
    iconUrl: `${RENDER}CC754A7E1DA8F20F320ECEB9AC51CBFC927A5AEC/1729338.png`,
    instruction: "Defeat the champion Risen gorilla in Siren's Landing.",
    wikiPath: 'Orrian_Gorilla_Sinew'
  },
  {
    bit: 13,
    name: 'Orrian Venom Glands',
    iconUrl: `${RENDER}97B8B52D09610EC6D0C95435D25535BD44EA0E6C/1729340.png`,
    instruction: "Defeat the champion Risen spider in Siren's Landing.",
    wikiPath: 'Orrian_Venom_Glands'
  },
  {
    bit: 14,
    name: 'Orrian Wraith Bindings',
    iconUrl: `${RENDER}6F600FE6199C06B00D5724701906C4F9A0FA73DA/1729341.png`,
    instruction: "Defeat the champion Risen wraith in Siren's Landing.",
    wikiPath: 'Orrian_Wraith_Bindings'
  },
  {
    bit: 15,
    name: 'Orrian Drake Scale',
    iconUrl: `${RENDER}5094B87D21F0950957D72AD042E7010880F8AF60/1205422.png`,
    instruction: "Defeat the champion Risen drake in Siren's Landing.",
    wikiPath: 'Orrian_Drake_Scale'
  }
]

export const AURORA_AWAKENING_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Sentient Seed',
    iconUrl: `${RENDER}DE465A533A5CAA3CFC4D33C1DD1A380F5AF56B3A/1729356.png`,
    instruction: 'Unlocks the journey to Aurora.',
    wikiPath: 'Sentient_Seed'
  },
  {
    bit: 1,
    name: 'Bloodstone Fen Hero',
    iconUrl: `${RENDER}940A35306F95B64B763FEC37D327704E69190607/1729298.png`,
    instruction: 'Complete Bloodstone Fen Master.',
    wikiPath: 'Bloodstone_Fen_Hero'
  },
  {
    bit: 2,
    name: 'Ember Bay Hero',
    iconUrl: `${RENDER}5E01271FFD45C0BA645E55D45C2ECE23EC0823BD/1729309.png`,
    instruction: 'Complete Ember Bay Master.',
    wikiPath: 'Ember_Bay_Hero'
  },
  {
    bit: 3,
    name: 'Bitterfrost Frontier Hero',
    iconUrl: `${RENDER}C028A44A06B2C8F5053AE9A45E731903E8079C5C/1729294.png`,
    instruction: 'Complete Bitterfrost Frontier Master.',
    wikiPath: 'Bitterfrost_Frontier_Hero'
  },
  {
    bit: 4,
    name: 'Lake Doric Hero',
    iconUrl: `${RENDER}693D519202CECCF1ABD8F50605343230969E634C/1729331.png`,
    instruction: 'Complete Lake Doric Master.',
    wikiPath: 'Lake_Doric_Hero'
  },
  {
    bit: 5,
    name: 'Draconis Mons Hero',
    iconUrl: `${RENDER}0506519960ADA42E3F430CC51D75CEAE5ABAAB21/1729307.png`,
    instruction: 'Complete Draconis Mons Master.',
    wikiPath: 'Draconis_Mons_Hero'
  },
  {
    bit: 6,
    name: "Siren's Landing Hero",
    iconUrl: `${RENDER}CFB572C3910245114BD4F13C3BC144F459435E2A/1729358.png`,
    instruction: "Complete Siren's Landing Master.",
    wikiPath: "Siren's_Landing_Hero"
  }
]
