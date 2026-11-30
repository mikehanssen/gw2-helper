import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order. Instructions are the in-game texts from /v2/achievements;
 * tips come from the GW2 wiki. Icons are from /v2/items, or the wiki where the API has no entry.
 * Verified on 2026-11-30.
 */

const RENDER = 'https://render.guildwars2.com/file/'
const WIKI_IMAGES = 'https://wiki.guildwars2.com/images/'

export const ENVOY_ARMOR_I_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Infused Living Crystal',
    iconUrl: `${RENDER}06B0E7BF9496B3195CB80CD037B0D54041797AE8/1302730.png`,
    instruction:
      'Get a Living Crystal from the Earth Elemental in Tangled Depths, then use it on the pillars after defeating the Vale Guardian in Spirit Vale to capture the leftover energy.',
    wikiPath: 'Infused_Living_Crystal'
  },
  {
    bit: 1,
    name: 'Infused Soul Mirror',
    iconUrl: `${RENDER}A3F34009C50E251B130E4C54644E1A64AB236022/1302739.png`,
    instruction:
      'Get a Soul Mirror from Burnisher Kengo in Auric Basin, then use it on the lit ghost sconce at the exit of the Spirit Woods in Spirit Vale.',
    wikiPath: 'Infused_Soul_Mirror'
  },
  {
    bit: 2,
    name: 'Auric Energy Crystal',
    iconUrl: `${RENDER}9EF26F80050CEF097237C80DA7A099BE45F807A3/1302723.png`,
    instruction:
      'Take an Energy Crystal from the Vale Guardian in Spirit Vale and use it to capture Auric energy in the Inner Chamber of Tarir, the Forgotten City (Auric Basin).',
    wikiPath: 'Auric_Energy_Crystal'
  },
  {
    bit: 3,
    name: 'Spirit Weave',
    iconUrl: `${RENDER}2DFEDE3E4459E1AEFFE44A24924F11F51830DBF1/1302754.png`,
    instruction:
      'Collect Spirit Threads from Gorseval in Spirit Vale. Infuse them with the ley-line energy released when a chak gerent dies near the Ley-Line Confluence in Tangled Depths, then combine 5 Energized Spirit Threads.',
    wikiPath: 'Spirit_Weave'
  },
  {
    bit: 4,
    name: 'Coagulated Ectoplasm',
    iconUrl: `${RENDER}4BDAFE0E5F4C63CC1DADB03AB63DF363182E739F/1302725.png`,
    instruction: 'Collect Ectoplasmic Residue in the Spirit Woods (Spirit Vale) and combine it into Coagulated Ectoplasm.',
    wikiPath: 'Coagulated_Ectoplasm'
  },
  {
    bit: 5,
    name: 'Core of Flame',
    iconUrl: `${RENDER}5B4268E440DA21CC3A69800C539FF41F6D539B3B/1302735.png`,
    instruction: 'Loot a Flame Core from the chest after defeating Sabetha the Saboteur (Spirit Vale).',
    wikiPath: 'Core_of_Flame'
  },
  {
    bit: 6,
    name: 'Arcane Dust',
    iconUrl: `${RENDER}1CF956591252F06F49BD6F7DBC2F90B422B5C115/1377786.png`,
    instruction:
      'Collect Powdered Aurillium high above central Tarir (Auric Basin) and combine it with Bloodstone Powder from Salvation Pass.',
    tip: 'Ingredient for the Spirit Quest Tonic.',
    wikiPath: 'Arcane_Dust'
  },
  {
    bit: 7,
    name: 'Mushroom Medley',
    iconUrl: `${RENDER}98A25DEEA0682E9F1DEFF195664BB924BD1E9348/1377799.png`,
    instruction:
      'Combine a Noxious Mushroom Cap, Mushroom Emperor Gills, an Orrian Truffle and a Sawgill Mushroom.',
    tip: 'Ingredient for the Spirit Quest Tonic.',
    wikiPath: 'Mushroom_Medley'
  },
  {
    bit: 8,
    name: 'Giant Beehive',
    iconUrl: `${RENDER}2092CAFC349F2031BBC341E7730BA6DC03031E0C/1377798.png`,
    instruction: 'Collect a Giant Beehive from the trees high above Salvation Pass (Forsaken Thicket).',
    tip: 'Ingredient for the Spirit Quest Tonic.',
    wikiPath: 'Giant_Beehive_(trophy)'
  },
  {
    bit: 9,
    name: 'Vial of Forsaken Thicket Waters',
    iconUrl: `${RENDER}0D223741915A809E98EB2A1A060219B12032DEDA/1377811.png`,
    instruction: 'Fill a vial at the fountains in the Temple of Salvation (Salvation Pass).',
    tip: 'Ingredient for the Spirit Quest Tonic.',
    wikiPath: 'Vial_of_Forsaken_Thicket_Waters'
  },
  {
    bit: 10,
    name: 'Spirit Quest Tonic',
    iconUrl: `${RENDER}02F8E1370E18720E6103E7C7339508C30ED6A8BF/1377810.png`,
    instruction: 'Combine Arcane Dust, Mushroom Medley, Giant Beehive and Vial of Forsaken Thicket Waters.',
    wikiPath: 'Spirit_Quest_Tonic'
  },
  {
    bit: 11,
    name: 'Bloodstone Fragment',
    iconUrl: `${RENDER}0DC10CC75CE5EF92253FAAA775C57E25B11CDFCF/1377788.png`,
    instruction: 'Loot a Bloodstone Fragment from the chest after defeating Matthias Gabrel (Salvation Pass).',
    wikiPath: 'Bloodstone_Fragment_(trophy)'
  },
  {
    bit: 12,
    name: 'Bloodstone Battery (Charged)',
    iconUrl: `${RENDER}7EFA67429808AA55EDE168343E9801E635DB64FA/1451296.png`,
    instruction:
      'Collect a Bloodstone Battery in the Stronghold of the Faithful and charge it at the machinery in Rata Novus (Tangled Depths).',
    wikiPath: 'Bloodstone_Battery_(Charged)'
  },
  {
    bit: 13,
    name: 'Soul of the Keep',
    iconUrl: `${RENDER}209861A43F2AE6043275B70E59A1F7C051A2A060/1451313.png`,
    instruction: 'Collect a Stone Soul after defeating the Keep Construct, then use chak goop to free the soul inside.',
    wikiPath: 'Soul_of_the_Keep'
  },
  {
    bit: 14,
    name: 'Tormented Aurillium',
    iconUrl: `${RENDER}54006972C2E144A601DC06BE7650D90F1F263135/1451305.png`,
    instruction:
      'Trade with Scavenger Rakatin in Auric Basin for Polished Aurillium, then use it to capture the tormented energies of the Twisted Castle.',
    wikiPath: 'Tormented_Aurillium'
  },
  {
    bit: 15,
    name: 'Spirit Strings',
    iconUrl: `${RENDER}216F47442BC1F52A6D32ED6736F3A11E2D52F9F8/1451314.png`,
    instruction: 'Buy Itzel Spirit Poison from Jaka Itzel (Verdant Brink) and use it while defeating the Keep Construct.',
    tip: "It drops from the Keep Construct's Coffer, not the environmental chest. Keep the poison effect active when you open the coffer.",
    wikiPath: 'Spirit_Strings'
  },
  {
    bit: 16,
    name: 'Bloodstone-Infused Ectoplasm',
    iconUrl: `${RENDER}62C547BC593942603192793F44031F22F531624A/1451294.png`,
    instruction: 'Found inside the Twisted Castle (Stronghold of the Faithful).',
    wikiPath: 'Bloodstone-Infused_Ectoplasm'
  },
  {
    bit: 17,
    name: 'White Mantle Ritual Goblet',
    iconUrl: `${RENDER}E859ABBCCBE75F0D9E2A95D80E1849FAE216AB50/1451317.png`,
    instruction: 'Loot a White Mantle Ritual Goblet from the chest after defeating Xera (Stronghold of the Faithful).',
    wikiPath: 'White_Mantle_Ritual_Goblet'
  }
]

export const ENVOY_ARMOR_II_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Crystalline Heart',
    iconUrl: `${RENDER}CDA1F2762D0A7AC275D2147C15026C042245EA35/1451297.png`,
    instruction: 'Have a level 500 crafter make it from 100 Crystalline Ingots.',
    tip: 'One Crystalline Heart completes the whole collection. Double-click it to prepare it before each infusion, and re-apply it after every death.',
    wikiPath: 'Crystalline_Heart'
  },
  {
    bit: 1,
    name: 'Vine Heart',
    iconUrl: `${WIKI_IMAGES}a/aa/Vine_Heart.png`,
    instruction: 'Infuse the Crystalline Heart with octovine essence in Auric Basin.',
    wikiPath: 'Vine_Heart'
  },
  {
    bit: 2,
    name: 'Burning Heart',
    iconUrl: `${WIKI_IMAGES}6/6f/Burning_Heart.png`,
    instruction: 'Infuse the Crystalline Heart inside the Volcanic fractal.',
    wikiPath: 'Burning_Heart'
  },
  {
    bit: 3,
    name: 'Frozen Heart',
    iconUrl: `${WIKI_IMAGES}1/18/Frozen_Heart.png`,
    instruction: 'Infuse the Crystalline Heart in the Snowblind fractal.',
    wikiPath: 'Frozen_Heart'
  },
  {
    bit: 4,
    name: 'Windy Heart',
    iconUrl: `${WIKI_IMAGES}c/c6/Windy_Heart.png`,
    instruction: 'Infuse the Crystalline Heart after being buffeted by a wyvern in Verdant Brink.',
    wikiPath: 'Windy_Heart'
  },
  {
    bit: 5,
    name: 'Sodden Heart',
    iconUrl: `${WIKI_IMAGES}a/af/Sodden_Heart.png`,
    instruction: 'Infuse the Crystalline Heart in the Aquatic Ruins fractal.',
    wikiPath: 'Sodden_Heart'
  },
  {
    bit: 6,
    name: 'Ley-Infused Heart',
    iconUrl: `${WIKI_IMAGES}d/d0/Ley-Infused_Heart.png`,
    instruction: "Infuse the Crystalline Heart in the ley lines underneath Dragon's Stand.",
    wikiPath: 'Ley-Infused_Heart'
  },
  {
    bit: 7,
    name: 'Cultivated Heart',
    iconUrl: `${WIKI_IMAGES}5/52/Cultivated_Heart.png`,
    instruction: 'Infuse the Crystalline Heart high in the Great Tree in Tangled Depths.',
    wikiPath: 'Cultivated_Heart'
  },
  {
    bit: 8,
    name: 'Penitent Heart',
    iconUrl: `${WIKI_IMAGES}b/b9/Penitent_Heart.png`,
    instruction: 'Infuse the Crystalline Heart inside the Bastion of the Penitent.',
    wikiPath: 'Penitent_Heart'
  },
  {
    bit: 9,
    name: 'Jade Heart',
    iconUrl: `${WIKI_IMAGES}0/00/Jade_Heart.png`,
    instruction:
      'Activate the Crystalline Heart and survive the Cairn the Indomitable encounter without being hit by Spatial Manipulation.',
    wikiPath: 'Jade_Heart'
  },
  {
    bit: 10,
    name: 'Protected Heart',
    iconUrl: `${WIKI_IMAGES}8/87/Protected_Heart.png`,
    instruction:
      'Activate the Crystalline Heart and survive the Recreation Sector in the Bastion of the Penitent while protected by its defenses.',
    wikiPath: 'Protected_Heart'
  },
  {
    bit: 11,
    name: 'Tormented Heart',
    iconUrl: `${WIKI_IMAGES}e/e3/Tormented_Heart.png`,
    instruction: 'Activate the Crystalline Heart and absorb energy from Rigom in the Bastion of the Penitent.',
    wikiPath: 'Tormented_Heart'
  },
  {
    bit: 12,
    name: 'Demonic Heart',
    iconUrl: `${RENDER}3B051FF89B583E64AAE2B26502EAF6435004403D/1634129.png`,
    instruction: 'Activate the Crystalline Heart and survive the Deimos encounter in the Bastion of the Penitent.',
    tip: 'You must attack Deimos yourself to get credit.',
    wikiPath: 'Demonic_Heart'
  },
  {
    bit: 13,
    name: 'Redeemed Heart',
    iconUrl: `${WIKI_IMAGES}5/5a/Redeemed_Heart.png`,
    instruction: 'Activate the Crystalline Heart and /kneel at the Tree of Solitude.',
    tip: 'Do this last, after every other heart. Works in any completed Bastion of the Penitent instance.',
    wikiPath: 'Redeemed_Heart'
  }
]
