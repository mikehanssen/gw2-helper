import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items and /v2/skins.
 * Instructions use the in-game texts where they exist; skin, Lifeblood and gap-filling texts come from
 * the GW2 wiki. Verified on 2026-11-30.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const ASTRAL_GIFTS_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Gift of Blood',
    iconUrl: `${RENDER}801E26996E5F172CC6450C104EBAB4E44F023950/1302176.png`,
    instruction:
      'Refined from 50 Vials Blood, 50 Vials of Thick Blood, 250 Vials of Potent Blood, and 100 Vials of Powerful Blood.',
    wikiPath: 'Gift_of_Blood'
  },
  {
    bit: 1,
    name: 'Gift of Bones',
    iconUrl: `${RENDER}7254B1CD565840690A9E66FD02B462A834334779/1302177.png`,
    instruction: 'Refined from 50 Bones, 50 Heavy Bones, 250 Large Bones, and 100 Ancient Bones.',
    wikiPath: 'Gift_of_Bones'
  },
  {
    bit: 2,
    name: 'Gift of Claws',
    iconUrl: `${RENDER}E0EE103FD3B8D1A83926BEFDDA7D5AFBE3946ED1/1302178.png`,
    instruction: 'Refined from 50 Claws, 50 Sharp Claws, 250 Large Claws, and 100 Vicious Claws.',
    wikiPath: 'Gift_of_Claws'
  },
  {
    bit: 3,
    name: 'Gift of Dust',
    iconUrl: `${RENDER}D20A5EF808673908059EE148A8B71242C3A4554C/1302181.png`,
    instruction:
      'Refined from 50 Piles of Radiant Dust, 50 Piles of Luminous Dust, 250 Piles of Incandescent Dust, and 100 Piles of Crystalline Dust.',
    wikiPath: 'Gift_of_Dust'
  },
  {
    bit: 4,
    name: 'Gift of Fangs',
    iconUrl: `${RENDER}A1275A0309ADB2AA6024974C353170E0D2364DCB/1302182.png`,
    instruction: 'Refined from 50 Fangs, 50 Sharp Fangs, 250 Large Fangs, and 100 Vicious Fangs.',
    wikiPath: 'Gift_of_Fangs'
  },
  {
    bit: 5,
    name: 'Gift of Scales',
    iconUrl: `${RENDER}2CB33CA326C61A5350B4E40C0C621605CB456C25/1302184.png`,
    instruction:
      'Refined from 50 Scales, 50 Smooth Scales, 250 Large Scales, and 100 Armored Scales.',
    wikiPath: 'Gift_of_Scales'
  },
  {
    bit: 6,
    name: 'Gift of Totems',
    iconUrl: `${RENDER}0DFC0F6DF2BEE3C83DB2EA28150FEB7A94FEA9F6/1302185.png`,
    instruction:
      'Refined from 50 Totems, 50 Engraved Totems, 250 Intricate Totems, and 100 Elaborate Totems.',
    wikiPath: 'Gift_of_Totems'
  },
  {
    bit: 7,
    name: 'Gift of Venom',
    iconUrl: `${RENDER}7A58234EAA165603433A0B37E0E7CEB8C455E600/1302186.png`,
    instruction:
      'Refined from 50 Venom Sacs, 50 Full Venom Sacs, 250 Potent Venom Sacs, and 100 Powerful Venom Sacs.',
    wikiPath: 'Gift_of_Venom'
  },
  {
    bit: 8,
    name: 'Gift of Condensed Might',
    iconUrl: `${RENDER}CCA4C2F8AF79D2EB0CFF381E3DDA3EA792BA7412/1302180.png`,
    instruction: "Lyhr in the Wizard's Tower can also help create this.",
    wikiPath: 'Gift_of_Condensed_Might'
  },
  {
    bit: 9,
    name: 'Gift of Condensed Magic',
    iconUrl: `${RENDER}09F42753049B20A54F6017B1F26A9447613016FE/1302179.png`,
    instruction: "Lyhr in the Wizard's Tower can also help create this.",
    wikiPath: 'Gift_of_Condensed_Magic'
  },
  {
    bit: 10,
    name: 'Gift of Magical Prosperity',
    iconUrl: `${RENDER}01084BAC0422D90B25E602097A6AA10B1EC8F3BF/3122197.png`,
    instruction:
      "In the Mystic Forge or the Wizard's Tower, combine 9 Mystic Clovers, a Gift of Condensed Magic, a Gift of Research, and a Gift of Craftsmanship to create the Gift of Magical Prosperity.",
    wikiPath: 'Gift_of_Magical_Prosperity'
  },
  {
    bit: 11,
    name: 'Gift of Mighty Prosperity',
    iconUrl: `${RENDER}4AECC35E2965C93004C273E722AA0AE80B943DE6/3122198.png`,
    instruction:
      "In the Mystic Forge or the Wizard's Tower, combine 9 Mystic Clovers, a Gift of Condensed Might, a Gift of Research, and a Gift of Craftsmanship to create the Gift of Mighty Prosperity.",
    wikiPath: 'Gift_of_Mighty_Prosperity'
  },
  {
    bit: 12,
    name: 'Gift of Expertise',
    iconUrl: `${RENDER}13936A08DB2E6EC6A2D340E4233BC79CACC8A0E1/3122196.png`,
    instruction:
      "In the Mystic Forge or the Wizard's Tower, combine 12 Amalgamated Essences, an Eldritch Scroll, 50 Obsidian Shards, and a Cube of Stabilized Dark Energy to create the Gift of Expertise.",
    wikiPath: 'Gift_of_Expertise'
  },
  {
    bit: 13,
    name: 'Gift of Research',
    iconUrl: `${RENDER}75E96691D495B9A7B7216F3A2D96309C72A7D596/2595111.png`,
    instruction: "Lyhr in the Wizard's Tower can also help create this.",
    wikiPath: 'Gift_of_Research'
  },
  {
    bit: 14,
    name: 'Gift of Craftsmanship',
    iconUrl: `${RENDER}A1D95FA449E5DF700C4DB20EBEBCB92007FE4397/3270630.png`,
    instruction:
      'Purchase from provisioners in major cities, the Maguuma Jungle, or the Horn of Maguuma.',
    wikiPath: 'Gift_of_Craftsmanship'
  },
  {
    bit: 15,
    name: 'Gift of the Astral Ward',
    iconUrl: `${RENDER}C47404C12AA33C0D69D7CBB5FEBC4412B9210C57/3122195.png`,
    instruction:
      "In the Mystic Forge or the Wizard's Tower, combine a Gift of Skywatch Archipelago, Gift of Amnytas, Gift of Inner Nayos, and Gift of Persistence to make the Gift of the Astral Ward.",
    wikiPath: 'Gift_of_the_Astral_Ward'
  },
  {
    bit: 16,
    name: 'Lesser Vision Crystal',
    iconUrl: `${RENDER}F304B2B4F078BBD2EBA347FBEC521C7047B672A9/1200199.png`,
    instruction:
      "Refined from 2 Bloodstone Bricks, 2 Dragonite Ingots, 2 Empyreal Stars, and an Augur's Stone obtained from Miyani or Mystic Forge attendants.",
    tip: 'Each Arcanum costs one Lesser Vision Crystal at Lyhr.',
    wikiPath: 'Lesser_Vision_Crystal'
  },
  {
    bit: 17,
    name: 'Bloodstone Brick',
    iconUrl: `${RENDER}9C03D6909B0A36EED87538C8D1FFFC27390FDF4E/631479.png`,
    instruction:
      'Refined from 100 Piles of Bloodstone Dust, 2 Obsidian Shards, and 10 Thermocatalytic Reagents.',
    wikiPath: 'Bloodstone_Brick'
  },
  {
    bit: 18,
    name: 'Empyreal Star',
    iconUrl: `${RENDER}1AF8B122915F042AF6749C0AE4583FA963DADF56/631483.png`,
    instruction:
      'Refined from 100 Empyreal Fragments, 2 Obsidian Shards, and 10 Thermocatalytic Reagents.',
    wikiPath: 'Empyreal_Star'
  },
  {
    bit: 19,
    name: 'Dragonite Ingot',
    iconUrl: `${RENDER}DD0CE05EB7F841A99D58A106EE0CDFBF6A96F9FB/631481.png`,
    instruction:
      'Refined from 100 Dragonite Ore, 2 Obsidian Shards, and 10 Thermocatalytic Reagents.',
    wikiPath: 'Dragonite_Ingot'
  },
  {
    bit: 20,
    name: 'Obsidian Shard',
    iconUrl: `${RENDER}AE16FCC326D80A3906B17B6A75E8A91980BE4670/434362.png`,
    instruction:
      'Usually purchased from laurel merchants, fractal vendors, Mastery vendors, and quartermasters across Tyria.',
    wikiPath: 'Obsidian_Shard'
  },
  {
    bit: 21,
    name: 'Gift of Skywatch Archipelago',
    iconUrl: `${RENDER}170FBCEA0B2F2EB2BDCC80F01577134A9A5B1A9B/3122200.png`,
    instruction: 'Earned in Skywatch Archipelago by completing all map locations.',
    wikiPath: 'Gift_of_Skywatch_Archipelago'
  },
  {
    bit: 22,
    name: 'Gift of Amnytas',
    iconUrl: `${RENDER}9AB1077FA5C02961EB2537EE80BFC5A77BB63743/3122194.png`,
    instruction: 'Earned in Amnytas by completing all map locations.',
    wikiPath: 'Gift_of_Amnytas'
  },
  {
    bit: 23,
    name: 'Gift of Inner Nayos',
    iconUrl: `${RENDER}39E830DF5892D30A09CDE2AAF80D75E071DA07D0/3122199.png`,
    instruction: 'Earned in Inner Nayos by transferring power to lanterns.',
    wikiPath: 'Gift_of_Inner_Nayos'
  },
  {
    bit: 24,
    name: 'Mystic Clover',
    iconUrl: `${RENDER}FE9DC3E10D4B2AE16DADEB07CF28A058570E2EF3/455855.png`,
    instruction:
      "Sometimes acquired by combining Mystic Coins, Obsidian Shards, Globs of Ectoplasm, and either Philosopher's Stones or Mystic Crystals in the Mystic Forge. Can also be purchased from strike, raid, or fractal vendors.",
    wikiPath: 'Mystic_Clover'
  },
  {
    bit: 25,
    name: 'Amalgamated Rift Essence',
    iconUrl: `${RENDER}41279A5101E4A871C0440FAA3F921DBC610C0D49/3123730.png`,
    instruction:
      'Refined from 250 Fine Rift Essences, 100 Masterwork Rift Essences, and 50 Rare Rift Essences. Essences can be found by hunting rifts.',
    wikiPath: 'Amalgamated_Rift_Essence'
  },
  {
    bit: 26,
    name: 'Purified Rift Essence',
    iconUrl: `${RENDER}BED8999F9DF2EEFDB3715A15E97DB17390CA0813/3123733.png`,
    instruction: 'Refined from an Amalgamated Essence and a Mystic Clover.',
    tip: 'Refining cannot be reverted, so only make the Purified Rift Essences you need.',
    wikiPath: 'Purified_Rift_Essence'
  },
  {
    bit: 27,
    name: 'Ball of Dark Energy',
    iconUrl: `${RENDER}073D6BA90E2434B02CDEC736AEA252202FA0BA71/1200192.png`,
    instruction:
      'Salvage an ascended weapon or armor piece with an Ascended Salvage Tool (guaranteed drop).',
    tip: 'Cheapest route: buy an ascended armor box from Smoxxi (raid vendor) for Magnetite Shards and salvage it.',
    wikiPath: 'Ball_of_Dark_Energy'
  },
  {
    bit: 28,
    name: 'Cube of Stabilized Dark Energy',
    iconUrl: `${RENDER}411E3F3A0B029113093E31530AAF022E7DDE241A/1200194.png`,
    instruction:
      'Refined from 1 Ball of Dark Energy and 75 Stabilizing Matrices. Stabilizing Matrices can be found in Chests of the Mists, salvaged from ascended rings, or purchased from the trading post.',
    wikiPath: 'Cube_of_Stabilized_Dark_Energy'
  },
  {
    bit: 29,
    name: 'Arcanum of Astral Footprints',
    iconUrl: `${RENDER}3D207F73B407B346E5C6E5B1587A0667BE5343A9/3122189.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Footprints achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Footprints'
  },
  {
    bit: 30,
    name: 'Arcanum of Astral Stride',
    iconUrl: `${RENDER}E804AD20FE92BF2F49270AC6BD9E534A9341CA29/3122192.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Stride achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Stride'
  },
  {
    bit: 31,
    name: 'Arcanum of Astral Grasp',
    iconUrl: `${RENDER}453C91B7BEF843DDC707D90E707D501955217623/3122190.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Grasp achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Grasp'
  },
  {
    bit: 32,
    name: 'Arcanum of Astral Heartbeat',
    iconUrl: `${RENDER}AB9E50730EE8FCD9E4692555BDD6ED176A52DD4E/3122191.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Heartbeat achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Heartbeat'
  },
  {
    bit: 33,
    name: 'Arcanum of Astral Bearing',
    iconUrl: `${RENDER}A0F5EE25B63DDA18D6E3C29B65BF0309C57FAF3C/3122188.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Bearing achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Bearing'
  },
  {
    bit: 34,
    name: 'Arcanum of Astral Thought',
    iconUrl: `${RENDER}65A9A8EB01E1D8FAB2B62016E737F2D91D54A300/3122193.png`,
    instruction:
      'Purchase from Lyhr with a Lesser Vision Crystal after completing the Legendary Astral Thought achievement.',
    tip: 'Needs the matching Arcanum collection below to be complete first.',
    wikiPath: 'Arcanum_of_Astral_Thought'
  }
]

export const ASTRAL_THOUGHT_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Helm skin',
    iconUrl: `${RENDER}ED3168C9AE6FB26BFE761AB60AB01FC7C8C5A43C/3123833.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Helm skin',
    iconUrl: `${RENDER}E19AB51C1DD1B16E5F5AA8C3EBDB1F5DC5C7B7E4/3123839.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Helm skin',
    iconUrl: `${RENDER}900E1B909006346807722A5B05A1EFA807503F0B/3188877.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Ignaxious',
    iconUrl: `${RENDER}09EAACA447AAF8BD96FC0CCED4D57799BBF87A40/3256309.png`,
    instruction: "Complete the event \"Defeat Ignaxious\" in Heitor's Dominion (Inner Nayos).",
    wikiPath: 'Lifeblood_of_Ignaxious'
  }
]

export const ASTRAL_BEARING_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Shoulders skin',
    iconUrl: `${RENDER}455A99C72DE82428A2A52A77C9DBA16BF527426C/3123835.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Shoulders skin',
    iconUrl: `${RENDER}22379400991D29E703ADB3636F57AFDFFAF9CA91/3123841.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Shoulders skin',
    iconUrl: `${RENDER}D7F8662A677AB79FCA333CCCE1A6F64BD10D5908/3188880.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Galene the Seething',
    iconUrl: `${RENDER}3FAB26955480AF9BDC06A8C87E64B940BFCE6792/3256308.png`,
    instruction: "Complete the event \"Defeat Galene the Seething\" at Droknar's Light.",
    wikiPath: 'Lifeblood_of_Galene_the_Seething'
  }
]

export const ASTRAL_HEARTBEAT_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Coat skin',
    iconUrl: `${RENDER}074640EB639622E9200307785FE4986BB716560D/3123831.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Coat skin',
    iconUrl: `${RENDER}2C69DA07423FADB62FE144515176B7261ACE185E/3123838.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Coat skin',
    iconUrl: `${RENDER}D9350FF32F80E314F24DF3DA2B09D1E0523BA0AE/3188875.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Nourys, Eyes of the Abyss',
    iconUrl: `${RENDER}729817F1E902E21032A0CDB83D2520CA7EA51119/3256312.png`,
    instruction: 'Complete the event "Defeat Nourys, the Eyes of the Abyss" at The World Spire.',
    wikiPath: 'Lifeblood_of_Nourys,_Eyes_of_the_Abyss'
  }
]

export const ASTRAL_GRASP_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Gloves skin',
    iconUrl: `${RENDER}08609FF4C16250449044DD943A6C01D2F66FFB7C/3123832.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Gloves skin',
    iconUrl: `${RENDER}19CDAF94920FEFFB491A7F2BF90C36177767016B/3123836.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Gloves skin',
    iconUrl: `${RENDER}5174F4B5E3B3B45D73183EEB07BC6AE85AEE02D8/3188876.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Pherus the Subjugator',
    iconUrl: `${RENDER}05C9AD9EC7F3C993663A2E98C0675C24A4C31123/3256313.png`,
    instruction:
      "Complete the event \"Defeat Pherus the Subjugator\" in Nyedra, Dreamer's Sanctum (Inner Nayos).",
    wikiPath: 'Lifeblood_of_Pherus_the_Subjugator'
  }
]

export const ASTRAL_STRIDE_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Leggings skin',
    iconUrl: `${RENDER}E2FD0ADAE3A502E9BB2F179E98C4334908F5E80A/3123834.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Leggings skin',
    iconUrl: `${RENDER}D83B5B1773FEA0DCCD1C1F0D9EC81B75E633FF31/3123840.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Leggings skin',
    iconUrl: `${RENDER}43E62CE3C477797925E5C946974360C503A2D676/3188878.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Knaebelag the Terror',
    iconUrl: `${RENDER}400530AF4446B64D04F3D3090819E272F3534508/3256310.png`,
    instruction: 'Complete the event "The Fangs That Gnash" in Nyedra Surrounds (Inner Nayos).',
    wikiPath: 'Lifeblood_of_Knaebelag_the_Terror'
  }
]

export const ASTRAL_FOOTPRINTS_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Astral Ward Boots skin',
    iconUrl: `${RENDER}B850A3205F26E8547ADC57175C5E6AD5D3413171/3123830.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Astral_Ward_armor'
  },
  {
    bit: 1,
    name: 'Rift Hunter Boots skin',
    iconUrl: `${RENDER}3F75D3DB0A1D211B4A07D9A6CD7FE2F729805DFB/3123837.png`,
    instruction:
      'Reward box from the Secrets of the Obscure story, or from the SotO reward track in PvP or WvW.',
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Rift_Hunter_armor'
  },
  {
    bit: 2,
    name: 'Oneiros-Spun Boots skin',
    iconUrl: `${RENDER}519E0A0F920B6E0CE86C74BACDE4F77DFC47B1BE/3188874.png`,
    instruction:
      "Buy from the Astral Ward Mage (Outfitter) or Lyhr in the Wizard's Tower for a Purified Rift Essence plus materials. Requires the Astral Craft mastery.",
    tip: 'Any weight counts: unlocking one weight unlocks all three.',
    wikiPath: 'Oneiros-Spun_armor'
  },
  {
    bit: 3,
    name: 'Lifeblood of Myros the Spiteful',
    iconUrl: `${RENDER}010F09DD97381A1BC05A0D0ADED1A4E7EA264933/3256311.png`,
    instruction:
      'Complete the event "Find and defeat the Kryptis patrol leaders" in The Bleeding Wastes.',
    wikiPath: 'Lifeblood_of_Myros_the_Spiteful'
  }
]

export const QUALITY_ARMOR_SKINS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Obsidian Heavy Helmet',
    iconUrl: `${RENDER}C905E4515CFB4AA52C7C57DF2F98D4DB0D04055D/3256184.png`,
    instruction: "Craft the Obsidian Heavy Helmet in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Helmet'
  },
  {
    bit: 1,
    name: 'Obsidian Heavy Pauldrons',
    iconUrl: `${RENDER}BAC307B13FD2A4A803CA5CED056916D7B34DDFF8/3256186.png`,
    instruction: "Craft the Obsidian Heavy Pauldrons in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Pauldrons'
  },
  {
    bit: 2,
    name: 'Obsidian Heavy Breastplate',
    iconUrl: `${RENDER}0E039364A11D5B9A0F40ADB9D0A7FD6FEDB64DB0/3256182.png`,
    instruction: "Craft the Obsidian Heavy Breastplate in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Breastplate'
  },
  {
    bit: 3,
    name: 'Obsidian Heavy Gauntlets',
    iconUrl: `${RENDER}78A5446DC86D5FDE540B45102F973D94A2EDC3C0/3256183.png`,
    instruction: "Craft the Obsidian Heavy Gauntlets in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Gauntlets'
  },
  {
    bit: 4,
    name: 'Obsidian Heavy Cuisses',
    iconUrl: `${RENDER}22BED3680AC1A1AB6B3ED4F8922891077DADF361/3256185.png`,
    instruction: "Craft the Obsidian Heavy Cuisses in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Cuisses'
  },
  {
    bit: 5,
    name: 'Obsidian Heavy Greaves',
    iconUrl: `${RENDER}0EB6787B05B90E21D7982A3B2E75460166C6520D/3256181.png`,
    instruction: "Craft the Obsidian Heavy Greaves in the Wizard's Tower.",
    wikiPath: 'Obsidian_Heavy_Greaves'
  },
  {
    bit: 6,
    name: 'Obsidian Medium Mask',
    iconUrl: `${RENDER}297112AF99D72E081010FE01DFD0EF4649192654/3256203.png`,
    instruction: "Craft the Obsidian Medium Mask in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Mask'
  },
  {
    bit: 7,
    name: 'Obsidian Medium Shoulders',
    iconUrl: `${RENDER}B2EE31E7095A7028CABB9462EA27433CDB340C48/3256205.png`,
    instruction: "Craft the Obsidian Medium Shoulders in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Shoulders'
  },
  {
    bit: 8,
    name: 'Obsidian Medium Jacket',
    iconUrl: `${RENDER}A7DB4B5B5244D8B9D6CC6F5ED9303CE63BE06BF2/3256201.png`,
    instruction: "Craft the Obsidian Medium Jacket in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Jacket'
  },
  {
    bit: 9,
    name: 'Obsidian Medium Gloves',
    iconUrl: `${RENDER}743805FF0EE34E1DA26EE45E0B075A6A3D47723F/3256202.png`,
    instruction: "Craft the Obsidian Medium Gloves in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Gloves'
  },
  {
    bit: 10,
    name: 'Obsidian Medium Leggings',
    iconUrl: `${RENDER}A021E1194C612DC313D62F73EA5799ED021C3D4F/3256204.png`,
    instruction: "Craft the Obsidian Medium Leggings in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Leggings'
  },
  {
    bit: 11,
    name: 'Obsidian Medium Boots',
    iconUrl: `${RENDER}DBDB22ABE39D5BAA76C2F4FC9B294B7AF9FFF81B/3256200.png`,
    instruction: "Craft the Obsidian Medium Boots in the Wizard's Tower.",
    wikiPath: 'Obsidian_Medium_Boots'
  },
  {
    bit: 12,
    name: 'Obsidian Light Crown',
    iconUrl: `${RENDER}1CC5E39F6362AD5B25081C090CBCB4F12512EB22/3256197.png`,
    instruction: "Craft the Obsidian Light Crown in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Crown'
  },
  {
    bit: 13,
    name: 'Obsidian Light Mantle',
    iconUrl: `${RENDER}0CAFA9029802161CF256331DC94480C76F413B5A/3256199.png`,
    instruction: "Craft the Obsidian Light Mantle in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Mantle'
  },
  {
    bit: 14,
    name: 'Obsidian Light Regalia',
    iconUrl: `${RENDER}46F1D0D780A0930E936B48B9B9BF720A7B239339/3256195.png`,
    instruction: "Craft the Obsidian Light Regalia in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Regalia'
  },
  {
    bit: 15,
    name: 'Obsidian Light Gloves',
    iconUrl: `${RENDER}C2EAC99A1F38707E4533C86F1AC45F6802D4F2AC/3256196.png`,
    instruction: "Craft the Obsidian Light Gloves in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Gloves'
  },
  {
    bit: 16,
    name: 'Obsidian Light Pants',
    iconUrl: `${RENDER}CE032615F504521DC30C6F780C09FBF137A5FA7A/3256198.png`,
    instruction: "Craft the Obsidian Light Pants in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Pants'
  },
  {
    bit: 17,
    name: 'Obsidian Light Shoes',
    iconUrl: `${RENDER}4D52B43E294580DD05592E1402F75D5F07CD7DE9/3256194.png`,
    instruction: "Craft the Obsidian Light Shoes in the Wizard's Tower.",
    wikiPath: 'Obsidian_Light_Shoes'
  }
]
