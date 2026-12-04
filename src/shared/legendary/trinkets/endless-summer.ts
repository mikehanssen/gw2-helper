import { MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'
import {
  bloodstoneShardStep,
  condensedT6Materials,
  forgeStep,
  itemMaterial,
  scaled,
  spiritShardMaterial
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  ENDLESS_SUMMER_ITEM as ES,
  SHARED_ITEM,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM,
  TRINKET_RECIPE
} from '@shared/legendary/trinkets/trinket-ids.ts'
import { RADIANCE_OF_THE_SUN_GOD_ITEMS } from '@shared/legendary/trinkets/endless-summer-collections.ts'
import type { LegendaryTrinket, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const RAYS: Containers = [[ES.giftOfRays]]
const SUN: Containers = [[ES.giftOfTheSun], ...RAYS]
const BEACH: Containers = [[ES.giftOfTheBeach], ...RAYS]
const GEMS: Containers = [[ES.giftOfInfusedGems], ...RAYS]
const SURVIVORS: Containers = [[ES.giftOfTheSurvivors]]
const PEOPLE: Containers = [[ES.giftOfThePeople]]

/** Rift essences per Amalgamated Rift Essence; ten are refined into Purified Rift Essence for the Gift of Rays. */
const RIFT_ESSENCES = [
  { id: 'fine-rift-essence', label: 'Fine Rift Essence', currencyId: 78, perAmalgamated: 250 },
  { id: 'masterwork-rift-essence', label: 'Masterwork Rift Essence', currencyId: 80, perAmalgamated: 100 },
  { id: 'rare-rift-essence', label: 'Rare Rift Essence', currencyId: 79, perAmalgamated: 50 }
] as const
const AMALGAMATED_NEEDED = 10

const MATERIALS: readonly MaterialTarget[] = [
  ...condensedT6Materials(2, scaled(SUN, 2)),
  {
    id: 'tales-of-dungeon-delving',
    label: 'Tales of Dungeon Delving',
    group: 'wallet',
    source: 'Dungeons',
    check: currencyAmount(1000, TRINKET_CURRENCY.talesOfDungeonDelving, [
      [ES.giftOfAscalon, 500],
      [ES.giftOfLight, 500],
      ...scaled(SUN, 1000)
    ])
  },
  itemMaterial({
    id: 'orichalcum-ingot',
    label: 'Orichalcum Ingot',
    group: 'crafting',
    source: 'Trading Post',
    itemId: SHARED_ITEM.orichalcumIngot,
    amount: 500,
    containers: [ES.giftOfTheSun, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'cured-hardened-leather-square',
    label: 'Cured Hardened Leather Square',
    group: 'crafting',
    source: 'Trading Post',
    itemId: ES.curedHardenedLeatherSquare,
    amount: 500,
    containers: [ES.giftOfTheSun, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'charged-lodestone',
    label: 'Charged Lodestone',
    group: 'crafting',
    source: 'Trading Post',
    itemId: ES.chargedLodestone,
    amount: 200,
    containers: [ES.giftOfTheSun, ES.giftOfRays]
  }),
  {
    id: 'sun-bead',
    label: 'Sun Bead',
    group: 'crafting',
    source: 'Karma vendor Cuadinti',
    // 250 for the Gift of the Sun + 30 for the Relic of the Sunless.
    check: itemAmount(280, [
      [ES.sunBead],
      [ES.giftOfTheSun, 250],
      [ES.relicOfTheSunless, 30],
      [ES.giftOfTheBeach, 30],
      [ES.giftOfRays, 280]
    ])
  },
  itemMaterial({
    id: 'pile-of-coarse-sand',
    label: 'Pile of Coarse Sand',
    group: 'crafting',
    source: 'Trading Post',
    itemId: ES.pileOfCoarseSand,
    amount: 250,
    containers: [ES.giftOfTheBeach, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'ley-infused-sand',
    label: 'Ley-Infused Sand',
    group: 'crafting',
    source: 'Trading Post',
    itemId: ES.leyInfusedSand,
    amount: 100,
    containers: [ES.giftOfTheBeach, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'coral-orb',
    label: 'Coral Orb',
    group: 'crafting',
    source: 'Trading Post',
    itemId: ES.coralOrb,
    amount: 250,
    containers: [ES.giftOfTheBeach, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'obsidian-shard',
    label: 'Obsidian Shard',
    group: 'crafting',
    source: 'Karma vendors',
    itemId: ITEM.obsidianShard,
    amount: 250,
    containers: [ES.giftOfInfusedGems, ES.giftOfRays]
  }),
  itemMaterial({
    id: 'mystic-runestone',
    label: 'Mystic Runestone',
    group: 'crafting',
    source: 'Miyani · 1 gold',
    itemId: SHARED_ITEM.mysticRunestone,
    amount: 100,
    containers: [ES.giftOfInfusedGems, ES.giftOfRays]
  }),
  spiritShardMaterial(1, GEMS),
  {
    id: 'mystic-clover',
    label: 'Mystic Clover',
    group: 'crafting',
    source: 'Mystic Forge',
    check: itemAmount(10, [[ITEM.mysticClover], [ES.purifiedRiftEssence, 1], [ES.giftOfRays, 10]])
  },
  {
    id: 'glob-of-ectoplasm',
    label: 'Glob of Ectoplasm',
    group: 'crafting',
    source: 'Trading Post',
    // 50 per Amalgamated Rift Essence + 15 for the Relic of the Sunless.
    check: itemAmount(515, [
      [ITEM.globOfEctoplasm],
      [ITEM.amalgamatedRiftEssence, 50],
      [ES.purifiedRiftEssence, 50],
      [ES.relicOfTheSunless, 15],
      [ES.giftOfTheBeach, 15],
      [ES.giftOfRays, 515]
    ])
  },
  ...RIFT_ESSENCES.map(
    (essence): MaterialTarget => ({
      id: essence.id,
      label: essence.label,
      group: 'wallet',
      source: 'Rift hunting',
      check: currencyAmount(essence.perAmalgamated * AMALGAMATED_NEEDED, essence.currencyId, [
        [ITEM.amalgamatedRiftEssence, essence.perAmalgamated],
        [ES.purifiedRiftEssence, essence.perAmalgamated],
        [ES.giftOfRays, essence.perAmalgamated * AMALGAMATED_NEEDED]
      ])
    })
  ),
  itemMaterial({
    id: 'chromatic-sap',
    label: 'Chromatic Sap',
    group: 'map-currency',
    source: 'Shipwreck Strand',
    itemId: ES.chromaticSap,
    amount: 500,
    containers: [ES.concentratedChromaticSap, ES.giftOfTheSurvivors]
  }),
  {
    id: 'aether-rich-sap',
    label: 'Aether-Rich Sap',
    group: 'map-currency',
    source: 'Shipwreck Strand',
    check: currencyAmount(500, TRINKET_CURRENCY.aetherRichSap, scaled(SURVIVORS, 500))
  },
  itemMaterial({
    id: 'raw-enchanting-stone',
    label: 'Raw Enchanting Stone',
    group: 'map-currency',
    source: 'Starlit Weald',
    itemId: ES.rawEnchantingStone,
    amount: 500,
    containers: [ES.patronOfTheMagicalArtsPlaque, ES.giftOfThePeople]
  }),
  {
    id: 'antiquated-ducat',
    label: 'Antiquated Ducat',
    group: 'map-currency',
    source: 'Starlit Weald',
    check: currencyAmount(500, TRINKET_CURRENCY.antiquatedDucat, scaled(PEOPLE, 500))
  },
  {
    id: 'karma',
    label: 'Karma',
    group: 'wallet',
    source: 'Wallet',
    // 300,000 each for the Concentrated Chromatic Sap and the Patron of the Magical Arts Plaque.
    check: currencyAmount(600_000, TRINKET_CURRENCY.karma, [
      [ES.concentratedChromaticSap, 300_000],
      [ES.giftOfTheSurvivors, 300_000],
      [ES.patronOfTheMagicalArtsPlaque, 300_000],
      [ES.giftOfThePeople, 300_000]
    ])
  }
]

export const ENDLESS_SUMMER: LegendaryTrinket = {
  kind: 'trinket',
  id: 'endless-summer',
  title: 'Endless Summer',
  description: 'Visions of Eternity ring, forged from the gifts of Shipwreck Strand, Starlit Weald and the hylek.',
  summary:
    'Visions of Eternity legendary ring. Mystic Forge: Gift of Rays + Gift of the Survivors + Gift of the People + ' +
    'Gift of the Hylek. No Mystic Tribute.',
  expansion: 'Visions of Eternity',
  itemId: TRINKET_ITEM.endlessSummer,
  trinketType: 'ring',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'rays', label: 'Gift of Rays', itemIds: [ES.giftOfRays] },
    { id: 'survivors', label: 'Gift of the Survivors', itemIds: [ES.giftOfTheSurvivors] },
    { id: 'people', label: 'Gift of the People', itemIds: [ES.giftOfThePeople] },
    { id: 'hylek', label: 'Gift of the Hylek', itemIds: [ES.giftOfTheHylek] }
  ],
  phases: [
    {
      id: 'sun',
      title: 'Gift of the Sun',
      steps: [
        {
          id: 'endless-summer.sun.ascalon',
          label: '2 Gifts of Ascalon',
          detail: '500 Tales of Dungeon Delving each.',
          check: itemAmount(2, [[ES.giftOfAscalon], [ES.giftOfLight], ...scaled(SUN, 2)]),
          wikiPath: 'Gift_of_Ascalon'
        },
        {
          id: 'endless-summer.sun.light-recipe',
          label: 'Learn Recipe: Gift of Light',
          detail: '10 gold from Miyani or a Mystic Forge Attendant.',
          check: { kind: 'recipe', ids: [TRINKET_RECIPE.giftOfLight] },
          wikiPath: 'Recipe:_Gift_of_Light'
        },
        {
          id: 'endless-summer.sun.armorsmith',
          label: 'Armorsmith at 400',
          check: { kind: 'crafting', rating: 400, discipline: 'Armorsmith' }
        },
        {
          id: 'endless-summer.sun.light',
          label: '2 Gifts of Light',
          detail: 'Gift of Ascalon + 250 Orichalcum Ingots + 250 Cured Hardened Leather Squares + 100 Charged Lodestones each.',
          check: itemAmount(2, [[ES.giftOfLight], ...scaled(SUN, 2)]),
          wikiPath: 'Gift_of_Light'
        },
        {
          id: 'endless-summer.sun.condensed-might',
          label: 'Gift of Condensed Might ×2',
          check: itemAmount(2, [[ITEM.giftOfCondensedMight], ...scaled(SUN, 2)]),
          wikiPath: 'Gift_of_Condensed_Might'
        },
        {
          id: 'endless-summer.sun.condensed-magic',
          label: 'Gift of Condensed Magic ×2',
          check: itemAmount(2, [[ITEM.giftOfCondensedMagic], ...scaled(SUN, 2)]),
          wikiPath: 'Gift_of_Condensed_Magic'
        },
        {
          id: 'endless-summer.sun.sun-beads',
          label: '250 Sun Beads',
          detail: '21 Karma each from Cuadinti.',
          check: itemAmount(250, [[ES.sunBead], ...scaled(SUN, 250)]),
          wikiPath: 'Sun_Bead'
        },
        {
          id: 'endless-summer.sun.gift',
          label: 'Forge the Gift of the Sun',
          check: itemAmount(1, SUN),
          wikiPath: 'Gift_of_the_Sun'
        }
      ]
    },
    {
      id: 'rays',
      title: 'Gift of Rays',
      steps: [
        {
          id: 'endless-summer.rays.relic',
          label: 'Relic of the Sunless',
          detail: 'Crafted at 400: 48 Piles of Lucent Crystal + 30 Sun Beads + 3 Charms of Skill + 15 Ecto.',
          check: itemAmount(1, [[ES.relicOfTheSunless], ...BEACH]),
          wikiPath: 'Relic_of_the_Sunless'
        },
        {
          id: 'endless-summer.rays.beach',
          label: 'Forge the Gift of the Beach',
          detail: '250 Piles of Coarse Sand + 100 Ley-Infused Sand + 250 Coral Orbs + Relic of the Sunless.',
          check: itemAmount(1, BEACH),
          wikiPath: 'Gift_of_the_Beach'
        },
        bloodstoneShardStep('endless-summer', GEMS),
        {
          id: 'endless-summer.rays.runestones',
          label: '100 Mystic Runestones',
          detail: '1 gold each from Miyani or a Mystic Forge Attendant.',
          check: itemAmount(100, [[SHARED_ITEM.mysticRunestone], ...scaled(GEMS, 100)]),
          wikiPath: 'Mystic_Runestone'
        },
        {
          id: 'endless-summer.rays.gems',
          label: 'Forge the Gift of Infused Gems',
          detail: '250 Obsidian Shards + 250 of one T6 gemstone + Bloodstone Shard + 100 Mystic Runestones.',
          check: itemAmount(1, GEMS),
          wikiPath: 'Gift_of_Infused_Gems'
        },
        {
          id: 'endless-summer.rays.amalgamated',
          label: '10 Amalgamated Rift Essences',
          detail: '250 Fine + 100 Masterwork + 50 Rare Rift Essence + 50 Ecto each.',
          check: itemAmount(AMALGAMATED_NEEDED, [
            [ITEM.amalgamatedRiftEssence],
            [ES.purifiedRiftEssence],
            ...scaled(RAYS, AMALGAMATED_NEEDED)
          ]),
          wikiPath: 'Amalgamated_Rift_Essence'
        },
        {
          id: 'endless-summer.rays.purified-recipe',
          label: 'Learn Recipe: Purified Rift Essence',
          check: { kind: 'recipe', ids: [TRINKET_RECIPE.purifiedRiftEssence] },
          wikiPath: 'Recipe:_Purified_Rift_Essence'
        },
        {
          id: 'endless-summer.rays.purified',
          label: '10 Purified Rift Essences',
          detail: 'Amalgamated Rift Essence + Mystic Clover each.',
          check: itemAmount(AMALGAMATED_NEEDED, [[ES.purifiedRiftEssence], ...scaled(RAYS, AMALGAMATED_NEEDED)]),
          wikiPath: 'Purified_Rift_Essence'
        },
        {
          id: 'endless-summer.rays.gift',
          label: 'Forge the Gift of Rays',
          check: itemAmount(1, RAYS),
          wikiPath: 'Gift_of_Rays'
        }
      ]
    },
    {
      id: 'survivors',
      title: 'Gift of the Survivors',
      steps: [
        {
          id: 'endless-summer.survivors.map',
          label: 'Map-complete Shipwreck Strand',
          detail: 'Rewards the Gift of Shipwreck Strand Exploration.',
          check: MANUAL
        },
        {
          id: 'endless-summer.survivors.mastery',
          label: 'Shipwreck Strand Mastery',
          detail: "36 map achievements; tier 4 rewards the Survivor's Enchanted Compass.",
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.shipwreckStrandMastery] },
          wikiPath: 'Shipwreck_Strand_Mastery'
        },
        {
          id: 'endless-summer.survivors.sap',
          label: 'Concentrated Chromatic Sap',
          detail: '500 Chromatic Sap + 250 gold + 300,000 Karma from Sharpwhisker.',
          check: itemAmount(1, [[ES.concentratedChromaticSap], ...SURVIVORS]),
          wikiPath: 'Concentrated_Chromatic_Sap'
        },
        {
          id: 'endless-summer.survivors.gift',
          label: 'Buy the Gift of the Survivors from Castaway Agnes',
          detail: "Concentrated Chromatic Sap + exploration gift + Survivor's Enchanted Compass + 500 Aether-Rich Sap.",
          check: itemAmount(1, SURVIVORS),
          wikiPath: 'Gift_of_the_Survivors'
        }
      ]
    },
    {
      id: 'people',
      title: 'Gift of the People',
      steps: [
        {
          id: 'endless-summer.people.map',
          label: 'Map-complete Starlit Weald',
          detail: 'Rewards the Gift of Starlit Weald Exploration.',
          check: MANUAL
        },
        {
          id: 'endless-summer.people.mastery',
          label: 'Starlit Weald Mastery',
          detail: '36 map achievements; tier 4 rewards the Seer Wreath of Service.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.starlitWealdMastery] },
          wikiPath: 'Starlit_Weald_Mastery'
        },
        {
          id: 'endless-summer.people.plaque',
          label: 'Patron of the Magical Arts Plaque',
          detail: '500 Raw Enchanting Stones + 250 gold + 300,000 Karma from Huntmaster Arnorr.',
          check: itemAmount(1, [[ES.patronOfTheMagicalArtsPlaque], ...PEOPLE]),
          wikiPath: 'Patron_of_the_Magical_Arts_Plaque'
        },
        {
          id: 'endless-summer.people.gift',
          label: 'Buy the Gift of the People from Canach',
          detail: 'Plaque + exploration gift + Seer Wreath of Service + 500 Antiquated Ducats.',
          check: itemAmount(1, PEOPLE),
          wikiPath: 'Gift_of_the_People'
        }
      ]
    },
    {
      id: 'hylek',
      title: 'Gift of the Hylek',
      steps: [
        {
          id: 'endless-summer.hylek.collection',
          label: 'Radiance of the Sun God',
          detail: 'Twenty hylek visits across Tyria, starting with Shaman Palak in Shipwreck Strand → Gift of the Hylek.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.radianceOfTheSunGod] },
          wikiPath: 'Radiance_of_the_Sun_God',
          subSteps: RADIANCE_OF_THE_SUN_GOD_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'endless-summer.hylek.gift',
          label: 'Gift of the Hylek',
          check: itemAmount(1, [[ES.giftOfTheHylek]]),
          wikiPath: 'Gift_of_the_Hylek'
        }
      ]
    },
    {
      id: 'craft',
      title: 'Craft',
      steps: [forgeStep('endless-summer', 'Forge Endless Summer in the Mystic Forge', 'Endless_Summer')]
    }
  ],
  materials: MATERIALS
}
