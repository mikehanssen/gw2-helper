import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'

export const GLIMMERING_RESIN_WEAPON_COLLECTOR_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Glimmering Resin Axe',
    iconUrl: `${RENDER}CA567C67F8ED3E95654C112460E5FED1006B655C/3771013.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Axe, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Axe"
  },
  {
    bit: 1,
    name: 'Glimmering Resin Dagger',
    iconUrl: `${RENDER}9CB97D5641771BBCDEE262D0191C55D7735A6E4B/3771019.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Dagger, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Dagger"
  },
  {
    bit: 2,
    name: 'Glimmering Resin Focus',
    iconUrl: `${RENDER}B6F42A13469BE6B0527EB4F7F07A06DA97C84006/3771021.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Focus, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Focus"
  },
  {
    bit: 3,
    name: 'Glimmering Resin Greatsword',
    iconUrl: `${RENDER}CFC93BBE29112EA6F70915CB0802901CC7B5CD0B/3771023.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Greatsword, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Greatsword"
  },
  {
    bit: 4,
    name: 'Glimmering Resin Hammer',
    iconUrl: `${RENDER}3AECEB342D54AA33D77901E3BAB44996FB47FB24/3771025.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Hammer, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Hammer"
  },
  {
    bit: 5,
    name: 'Glimmering Resin Longbow',
    iconUrl: `${RENDER}6DDD9CB5073E940347976196039D5C903E5EAC33/3771017.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Longbow, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Longbow"
  },
  {
    bit: 6,
    name: 'Glimmering Resin Mace',
    iconUrl: `${RENDER}46F0BBE45B39191FE823789B7B03040C6A3F50F3/3771027.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Mace, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Mace"
  },
  {
    bit: 7,
    name: 'Glimmering Resin Pistol',
    iconUrl: `${RENDER}0C5D0275BCA6572C4758A65A70015ABE2C754ED3/3771029.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Pistol, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Pistol"
  },
  {
    bit: 8,
    name: 'Glimmering Resin Rifle',
    iconUrl: `${RENDER}15382D1849E54D17050E223BD55866230E0D5E05/3771031.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Rifle, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Rifle"
  },
  {
    bit: 9,
    name: 'Glimmering Resin Scepter',
    iconUrl: `${RENDER}EBF100902DBF5C1F0DB06C96090D6C757A3790E5/3771033.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Scepter, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Scepter"
  },
  {
    bit: 10,
    name: 'Glimmering Resin Shield',
    iconUrl: `${RENDER}E24A605D97FB311BC1E649350A7B690BD9BAD852/3771035.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Shield, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Shield"
  },
  {
    bit: 11,
    name: 'Glimmering Resin Short Bow',
    iconUrl: `${RENDER}3AC0756B9BEFB6C24B3C71E8EA1159CC4841270A/3771037.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Short Bow, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Short_Bow"
  },
  {
    bit: 12,
    name: 'Glimmering Resin Spear',
    iconUrl: `${RENDER}1A5329042700762176E0FF3039A069674E3831D9/3771039.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Spear, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Spear"
  },
  {
    bit: 13,
    name: 'Glimmering Resin Staff',
    iconUrl: `${RENDER}B208959D481477CFCE0FFC7DB0180CF92D2D9093/3771042.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Staff, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Staff"
  },
  {
    bit: 14,
    name: 'Glimmering Resin Sword',
    iconUrl: `${RENDER}4908CF61DD02613C6E4E3D4A3D07999510C757DF/3771046.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Sword, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Sword"
  },
  {
    bit: 15,
    name: 'Glimmering Resin Torch',
    iconUrl: `${RENDER}5D1EBC3402FFD79E539EC9E06D49AA5CF7C92A94/3771048.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Torch, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Torch"
  },
  {
    bit: 16,
    name: 'Glimmering Resin Warhorn',
    iconUrl: `${RENDER}B0FE95DA7FDD2A1871BEA59B780A25FF6CC30A61/3771053.png`,
    instruction:
      "Craft at 400 (Artificer, Huntsman or Weaponsmith) from a Chromatic Resin Warhorn, its oiled component, 10 Globs of Ectoplasm and 250 Research Notes, or buy it in Eternity's Garden after the daily renown heart. Recipes cost 5 Shadowstone Fragments from Historian Meliza.",
    wikiPath: "Berserker's_Glimmering_Resin_Warhorn"
  }
]
