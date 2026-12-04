import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const RIDING_SKYSCALES_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: "A Skyscale's Choice",
    iconUrl: `${RENDER}C169769F7200EAFD31144DD0306909AF98B23449/220886.png`,
    instruction: "Talk to Gorrik in Sun's Refuge.",
    wikiPath: "A_Skyscale's_Choice"
  },
  {
    bit: 1,
    name: 'Skyscale Saddle',
    iconUrl: `${RENDER}0EC263659248745CCE60BDD2C29F92DC20F6C4BF/2140311.png`,
    instruction: 'Complete the Skyscale Saddle collection.',
    wikiPath: 'Skyscale_Saddle_(item)'
  },
  {
    bit: 2,
    name: 'A Lesson in Flying',
    iconUrl: `${RENDER}C169769F7200EAFD31144DD0306909AF98B23449/220886.png`,
    instruction: 'Meet Gorrik on a bluff just to the northeast of the Fortress of Jahai in Jahai Bluffs.',
    wikiPath: 'A_Lesson_in_Flying'
  },
  {
    bit: 3,
    name: 'Skyscale Flight',
    iconUrl: `${RENDER}A3541932054E7FCBF7E30D41A4EEEFE74228FE01/2140328.png`,
    instruction: 'Complete the Skyscale Flight collection.',
    wikiPath: 'Skyscale_Flight_(item)'
  }
]

export const VISIONS_OF_ISTAN_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Corsair Turban',
    iconUrl: `${RENDER}56D34F2AAFC03392564602B54F5601F1911040A8/1895227.png`,
    instruction: 'Complete "Daybreak" Mastery or Domain of Istan Reward Track.',
    wikiPath: 'Heavy_Corsair_Turban_(skin)'
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}E4E861B23374A55493BA9C49B8F0F6CE541AD56A/2149875.png`,
    instruction:
      'Somewhere near the Mordant Crescent Great Hall in the Domain of Istan. The Memory Fragment is located above Plaza of Resurgence, easiest reached by flying onto the gate first and ascending from there.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Istan)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Taimi',
    iconUrl: `${RENDER}BF4500AD9166AECD123FCC1D2EC8E6A7109E4E09/2149870.png`,
    instruction:
      'Somewhere near Chalon Docks Waypoint in the Domain of Istan. Acquired by interacting with Partially Corrupted Data Entry, located south of Chalon Docks Waypoint, next to Alaleh on top of a barrel.',
    wikiPath: 'Vision_of_Allies:_Taimi'
  },
  {
    bit: 3,
    name: 'Vision of Enemies: Warden Amala',
    iconUrl: `${RENDER}061D9CF1CD08E0AAD0552A7AA0EB0D4EFABB0F7B/2149883.png`,
    instruction:
      'Defeat Warden Amala in the Mordant Crescent Great Hall while holding a Memory Essence Encapsulator in your inventory. Has to be the Defeat Warden Amala event, not the story fight.',
    wikiPath: 'Vision_of_Enemies:_Warden_Amala'
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Domain of Istan',
    iconUrl: `${RENDER}3ADD36C954B79F20DB745CCC081036BADE521339/2149892.png`,
    instruction:
      'Use your skyscale to access a rift near the Astralarium in the Domain of Istan. The rift is located on top of the big telescope at Astralarium Waypoint, right next to the vista.',
    wikiPath: 'Vision_of_Landscapes:_Domain_of_Istan'
  },
  {
    bit: 5,
    name: 'Vision of Equipment: Astral Weapons',
    iconUrl: `${RENDER}A378027AE5CDF05F07435ACB04F84E28C02FC35C/2149886.png`,
    instruction: 'Purchased from Yasna for 5 gold after crafting 6 Astral weapons.',
    wikiPath: 'Vision_of_Equipment:_Astral_Weapons'
  },
  {
    bit: 6,
    name: 'Vision of Action: Domain of Istan',
    iconUrl: `${RENDER}C899371A123EEC3DEC03F8D70665D26A0B4D060D/2149864.png`,
    instruction: 'Stop the supply of deathly materials.',
    wikiPath: 'Vision_of_Action:_Domain_of_Istan'
  }
]

export const VISIONS_OF_SANDSWEPT_ISLES_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Olmakhan Mantle',
    iconUrl: `${RENDER}1FC2D41F436D080AD8D00BE736EF9FF3CF38083A/1947623.png`,
    instruction: 'Complete "A Bug in the System" Mastery or Sandswept Isles Reward Track.',
    wikiPath: 'Olmakhan_Mantle_(heavy_skin)'
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}D8A1E6A126D9AA6AA84DBABD3CFAE03D430246DE/2149876.png`,
    instruction:
      'Somewhere near the Atholma in the Sandswept Isles. Located on top of the cliff directly north of Atholma Waypoint, in the air near a tree.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Sandswept_Isles)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Rox',
    iconUrl: `${RENDER}25C424E4FA56F30CC940E20B6802B1D54EEDA4BB/2149871.png`,
    instruction:
      'Somewhere near Jemandi Market in the Sandswept Isles. Acquired by interacting with Unfinished Field Report located slightly north-west of Atholma Waypoint, on top of a crate directly across of Olmakhan Villager and the Repair Anvil.',
    wikiPath: 'Vision_of_Allies:_Rox'
  },
  {
    bit: 3,
    name: "Vision of Enemies: Kuda's Subjects",
    iconUrl: `${RENDER}303A03BA984860B3CF9135AE74936E531FB6BB4E/2149884.png`,
    instruction:
      "Defeat Kuda's test subjects within the Specimen Chamber while holding a Memory Essence Encapsulator in your inventory.",
    wikiPath: "Vision_of_Enemies:_Kuda's_Subjects"
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Sandswept Isles',
    iconUrl: `${RENDER}3D326E32DB97030908314FEFCAA0913ED56B97B7/2149893.png`,
    instruction:
      'Use your skyscale to access a rift near the Iron Whale in the Sandswept Isles. Located above The Iron Whale, easily reached from Atholma Waypoint. This is not to be mistaken with the rift to the north of The Iron Whale.',
    wikiPath: 'Vision_of_Landscapes:_Sandswept_Isles'
  },
  {
    bit: 5,
    name: 'Vision of Equipment: Olmakhan Bandolier',
    iconUrl: `${RENDER}3DC0D021FF2E7CF229C26D3AB4A53EBAA571CA76/2149887.png`,
    instruction:
      'Acquire the Reinforced Olmakhan Bandolier. If not awarded retroactively, the player needs to buy Vision of Equipment: Olmakhan Bandolier from Ethall, after acquiring the Reinforced Olmakhan Bandolier.',
    wikiPath: 'Vision_of_Equipment:_Olmakhan_Bandolier'
  },
  {
    bit: 6,
    name: 'Vision of Action: Sandswept Isles',
    iconUrl: `${RENDER}070ACA0B020F4C13B7D6020EF87C2E117451B7CF/2149865.png`,
    instruction: 'Help the youth learn to provide.',
    wikiPath: 'Vision_of_Action:_Sandswept_Isles'
  }
]

export const VISIONS_OF_KOURNA_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Corsair Jerkin',
    iconUrl: `${RENDER}FC0719CAD3BD0A3FB90A115A42923109E223551D/1999213.png`,
    instruction:
      'Complete "Long Live the Lich" Mastery. Choosing one weight unlocks the others, you don\'t need to take heavy specifically. Can also be obtained by completing Domain of Kourna Reward Track and choosing Corsair Jerkin Box. You don\'t need to choose heavy specifically using this method either.',
    wikiPath: 'Heavy_Corsair_Jerkin_(skin)'
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}2DBE7ACD47E70DA4B40C9318F67BC5F4A47BB347/2149877.png`,
    instruction:
      'Somewhere near Zelbahn Garrison in the Domain of Kourna. Almost directly above Lady Camilla, just north of the Allied Encampment Waypoint.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Kourna)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Blish',
    iconUrl: `${RENDER}C7134CD8E66280B7D2793F19C566B9721E645019/2149872.png`,
    instruction:
      'Somewhere near the Allied Encampment in the Domain of Kourna. Interact with the Data Log Printout directly west of Lady Camilla.',
    wikiPath: 'Vision_of_Allies:_Blish'
  },
  {
    bit: 3,
    name: 'Vision of Enemies: Olori Ogun',
    iconUrl: `${RENDER}6252B86EC0CE1568071459907B54A5FD6391102C/2149885.png`,
    instruction:
      'Defeat Troopmarshal Olori Ogun in the Domain of Kourna while holding a Memory Essence Encapsulator in your inventory. Defeat Troopmarshal Olori Ogun in the Domain of Kourna while holding a Memory Essence Encapsulator in your inventory.',
    wikiPath: 'Vision_of_Enemies:_Olori_Ogun'
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Domain of Kourna',
    iconUrl: `${RENDER}B709AAFA2F2CE626B126623C0102A4F4CAC8F4CA/2149894.png`,
    instruction:
      'Use your skyscale to access a rift near the highest point of the Allied Encampment within the Domain of Kourna. Right above the Domain of Kourna Insight: Allied Encampment.',
    wikiPath: 'Vision_of_Landscapes:_Domain_of_Kourna'
  },
  {
    bit: 5,
    name: 'Banner of the Commander',
    iconUrl: `${RENDER}F6FEA007DDF8F67060D063E8057C0D4BD6701D35/1998808.png`,
    instruction:
      'Craft at 500 (Armorsmith, Leatherworker or Tailor) through the More Than a Hero collection: Lacquered Banner Pole, Banner Pennon, 25 Orichalcum Ingots and 20 Unidentified Dye.',
    wikiPath: 'Banner_of_the_Commander'
  },
  {
    bit: 6,
    name: 'Vision of Action: Domain of Kourna',
    iconUrl: `${RENDER}7A4D2CB1409AD3B477065F5767F321EB21B1C267/2149866.png`,
    instruction:
      "Perform an ancient ritual with unlikely allies. Complete Dance with the choya to assist Tebb's research (80).",
    wikiPath: 'Vision_of_Action:_Domain_of_Kourna'
  }
]

export const VISIONS_OF_JAHAI_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: "Updated Record of Joko's Deeds",
    iconUrl: `${RENDER}0673D2B2010AE668C4DA796A19F7D7F7BB617362/1766006.png`,
    instruction:
      'Available to purchase from Trader Hyacinth upon completion of the "A Star to Guide Us" Mastery achievement.',
    wikiPath: "Updated_Record_of_Joko's_Deeds"
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}6DDFDB12170B184DE765A37B7DFF6D6C17410874/2149878.png`,
    instruction: 'Somewhere near Venta Pass Waypoint in Jahai Bluffs. High above the Venta Pass waypoint.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Jahai)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Braham',
    iconUrl: `${RENDER}6FA5D4D741EA09B176C91541F84E273473DE9D27/2149873.png`,
    instruction:
      "Somewhere near Mirza's Rest in the Jahai Bluffs. Interact with the Undelivered Letter north-east of Mirza's Rest at the base of the tree in the water.",
    wikiPath: 'Vision_of_Allies:_Braham'
  },
  {
    bit: 3,
    name: 'Vision of Enemies: Death-Branded Shatterer',
    iconUrl: `${RENDER}9E55797F620E6112030BD53A055CEEF6BD6B263E/2149881.png`,
    instruction:
      'Defeat Death-Branded Shatterer within Jahai Bluffs while holding a Memory Essence Encapsulator in your inventory.',
    wikiPath: 'Vision_of_Enemies:_Death-Branded_Shatterer'
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Jahai Bluffs',
    iconUrl: `${RENDER}AB0E46A57C0BE29751F7B83CB7C3FAB2086579DC/2149895.png`,
    instruction:
      "Use your skyscale to access a rift high above the Displaced Towers in Jahai Bluffs. Very top of the tower at Displaced Vizier's Tower.",
    wikiPath: 'Vision_of_Landscapes:_Jahai_Bluffs'
  },
  {
    bit: 5,
    name: 'Vision of Equipment: Elegy Armor',
    iconUrl: `${RENDER}5121B83314954BDB080D0F373BCD019315FE9091/2149889.png`,
    instruction: 'Complete the The Convergence of Sorrow I: Elegy achievement, and then speak with Amira.',
    wikiPath: 'Vision_of_Equipment:_Elegy_Armor'
  },
  {
    bit: 6,
    name: 'Vision of Action: Jahai Bluffs',
    iconUrl: `${RENDER}F4069104BFFF2AEE946B481317B1B808056F2043/2149867.png`,
    instruction: "Thwart an imposter's sinister plans.",
    wikiPath: 'Vision_of_Action:_Jahai_Bluffs'
  }
]

export const VISIONS_OF_THUNDERHEAD_PEAKS_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Corsair Leggings',
    iconUrl: `${RENDER}992E7C0E3C2F06B2D6911C939AF59DD42101C7E7/2083734.png`,
    instruction: 'Complete "All or Nothing" Mastery or Thunderhead Peaks Reward Track.',
    wikiPath: 'Heavy_Corsair_Leggings_(skin)'
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}BE45F6E130E90207D0664E7B300FF2DD255453A6/2149879.png`,
    instruction: 'Somewhere near the The Forge in the Thunderhead Peaks. Directly above The Forge.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Thunderhead_Peaks)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Caithe',
    iconUrl: `${RENDER}6D929E23E078BDD3921A1800A0A329AF3238074E/2149874.png`,
    instruction:
      "Somewhere near History's End Waypoint in Thunderhead Peaks. Interact with the Torn Page just southwest of the History's End Waypoint.",
    wikiPath: 'Vision_of_Allies:_Caithe'
  },
  {
    bit: 3,
    name: 'Vision of Enemies: Wrathbringer',
    iconUrl: `${RENDER}4C09145AA5B169A105C255014B0DA0B6AC264412/2149882.png`,
    instruction:
      'Defeat Wrathbringer in Thunderhead Keep while holding a Memory Essence Encapsulator in your inventory.',
    wikiPath: 'Vision_of_Enemies:_Wrathbringer'
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Thunderhead Peaks',
    iconUrl: `${RENDER}96253E53D5DF67FADC2B7EEC24C9BED9C9B0F2B1/2149896.png`,
    instruction:
      'Use your skyscale to access a rift near the Weeping Sisters in Thunderhead Peaks. Begins in a cave to the southeast of The Weeping Sisters.',
    wikiPath: 'Vision_of_Landscapes:_Thunderhead_Peaks'
  },
  {
    bit: 5,
    name: 'Vision of Equipment: Dragonsblood Weapons',
    iconUrl: `${RENDER}EA2617D60C2ED0A0593B321B37963FFCF529201B/2149890.png`,
    instruction:
      'Forge Master Hilina holds the secrets to ancient weaponry. Craft six different Dragonsblood weapons. You will need 360 Branded Mass and 18 Exquisite Serpentite Jewels to craft the necessary amount of weapons. You need to buy Vision of Equipment: Dragonsblood Weapons from Forge Master Hilina after completing the six weapons.',
    wikiPath: 'Vision_of_Equipment:_Dragonsblood_Weapons'
  },
  {
    bit: 6,
    name: 'Vision of Action: Thunderhead Peaks',
    iconUrl: `${RENDER}60AD0A3E40DF74770F2F254AA7AFF3ED03D82B21/2149868.png`,
    instruction: 'Come to the aid of a peaceful people.',
    wikiPath: 'Vision_of_Action:_Thunderhead_Peaks'
  }
]

export const VISIONS_OF_DRAGONFALL_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Heavy Corsair Boots',
    iconUrl: `${RENDER}A16FC15D7E3C7FEA0458E93178CAECB391DABE3F/2140892.png`,
    instruction: 'Complete "War Eternal" Mastery or Dragonfall Reward Track.',
    wikiPath: 'Heavy_Corsair_Boots_(skin)'
  },
  {
    bit: 1,
    name: 'Vision of Dragons: Aurene',
    iconUrl: `${RENDER}32BB9D78DF0D2D9F0BB137D65DAD31DF29083EBF/2149880.png`,
    instruction:
      'Somewhere near Airdrome Port in Dragonfall. The Memory Fragment is located on top of the tall pillar next to the Pact Command Waypoint, above General Almorra Soulkeeper, next to the airship. It can be reached from the top of the airship.',
    wikiPath: 'Vision_of_Dragons:_Aurene_(Dragonfall)'
  },
  {
    bit: 2,
    name: 'Vision of Allies: Zafirah',
    iconUrl: `${RENDER}D190BA9FDD9F070E0D1FCD7713741000582F5B54/2038620.png`,
    instruction:
      'Somewhere near the Pact Outpost in Dragonfall. Interact with the Torn Journal Page next to the Traveling Elonian Trader.',
    wikiPath: 'Vision_of_Allies:_Zafirah'
  },
  {
    bit: 3,
    name: 'Vision of Enemies: Ley-Infused Enemy',
    iconUrl: `${RENDER}9E55797F620E6112030BD53A055CEEF6BD6B263E/2149881.png`,
    instruction:
      'Defeat a ley-infused enemy while holding a Memory Essence Encapsulator in your inventory. Complete any subevent of Bonus Event: Defeat the ley-infused champion.',
    wikiPath: 'Vision_of_Enemies:_Ley-Infused_Enemy'
  },
  {
    bit: 4,
    name: 'Vision of Landscapes: Dragonfall',
    iconUrl: `${RENDER}71FAEF33B51ECFAD3E67067B1C6F0101BECB0B4C/2149897.png`,
    instruction:
      "Use your skyscale to access a rift near the Necrotic Coast within Dragonfall. West of Wailing Basin on the island at water level, near the lonely tree. You'll have to follow the volatile magic till the end rift. The magic must be collected in order.",
    wikiPath: 'Vision_of_Landscapes:_Dragonfall'
  },
  {
    bit: 5,
    name: 'Vision of Equipment: Dragon Champion Armor',
    iconUrl: `${RENDER}620FFD0C2B3F04DE570BA31F56C5DC1DC541CE59/2149891.png`,
    instruction:
      'Complete one weight class of Tier 1 Mist Shard armor. Purchased from the Traveling Elonian Trader in Dragonfall.',
    wikiPath: 'Vision_of_Equipment:_Dragon_Champion_Armor'
  },
  {
    bit: 6,
    name: 'Vision of Action: Dragonfall',
    iconUrl: `${RENDER}BC06169F6D342332DE1CAE9C2A6D9BA4D419EA51/2149869.png`,
    instruction:
      "Collect strategic resources for the war effort. Complete one of: Collect Eternal Embers, Collect Melandru's Tears throughout Melandru's Lost Domain, Collect Soul Binders throughout the Underworld.",
    wikiPath: 'Vision_of_Action:_Dragonfall'
  }
]

export const VISION_I_AWAKENING_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Visions of Istan',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Istan collection.',
    wikiPath: 'Visions_of_Istan'
  },
  {
    bit: 1,
    name: 'Visions of Sandswept Isles',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Sandswept Isles collection.',
    wikiPath: 'Visions_of_Sandswept_Isles'
  },
  {
    bit: 2,
    name: 'Visions of Kourna',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Kourna collection.',
    wikiPath: 'Visions_of_Kourna'
  },
  {
    bit: 3,
    name: 'Visions of Jahai',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Jahai collection.',
    wikiPath: 'Visions_of_Jahai'
  },
  {
    bit: 4,
    name: 'Visions of Thunderhead Peaks',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Thunderhead Peaks collection.',
    wikiPath: 'Visions_of_Thunderhead_Peaks'
  },
  {
    bit: 5,
    name: 'Visions of Dragonfall',
    iconUrl: `${RENDER}0506D2001B6C522B16071BF54EDED47B079A03B8/1730770.png`,
    instruction: 'Complete the Visions of Dragonfall collection.',
    wikiPath: 'Visions_of_Dragonfall'
  }
]
