import { INFO, MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { ACHIEVEMENT, CURRENCY, ITEM, REFINED_ENVOY_BY_WEIGHT } from '@shared/legendary/gw2-ids.ts'
import { ENVOY_ARMOR_I_ITEMS, ENVOY_ARMOR_II_ITEMS } from '@shared/legendary/sets/envoy-collections.ts'
import { SLOTS } from '@shared/legendary/tracker-types.ts'
import type { LegendarySet, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const PACT_CURRENCY_SOURCES = [
  [ITEM.giftOfThePact, 250],
  [ITEM.giftOfDedication, 250]
] as const

/** Each Gift of Prosperity holds one Condensed Might and one Condensed Magic gift (100 of each T6). */
const MIGHT_T6_SOURCES = [
  [ITEM.giftOfCondensedMight, 100],
  [ITEM.giftOfProsperity, 100]
] as const
const MAGIC_T6_SOURCES = [
  [ITEM.giftOfCondensedMagic, 100],
  [ITEM.giftOfProsperity, 100]
] as const

const T6_PER_SET = 600

const MATERIALS: readonly MaterialTarget[] = [
  {
    id: 'legendary-insight',
    label: 'Legendary Insight',
    group: 'wallet',
    source: 'Raids',
    check: currencyAmount(150, CURRENCY.legendaryInsight, [[ITEM.giftOfProwess, 25]])
  },
  {
    id: 'mystic-clover',
    label: 'Mystic Clover',
    group: 'crafting',
    source: 'Mystic Forge',
    check: itemAmount(90, [[ITEM.mysticClover], [ITEM.giftOfProsperity, 15]])
  },
  {
    id: 'obsidian-shard',
    label: 'Obsidian Shard',
    group: 'crafting',
    source: 'Karma vendors',
    check: itemAmount(300, [[ITEM.obsidianShard], [ITEM.giftOfProwess, 50]])
  },
  {
    id: 'spirit-shard',
    label: 'Spirit Shard',
    group: 'wallet',
    source: 'Wallet',
    check: currencyAmount(300, CURRENCY.spiritShard, [
      [ITEM.eldritchScroll, 50],
      [ITEM.giftOfProwess, 50]
    ])
  },
  {
    id: 'provisioner-token',
    label: 'Provisioner Token',
    group: 'wallet',
    source: 'Faction Provisioners',
    check: currencyAmount(300, CURRENCY.provisionerToken, [
      [ITEM.giftOfCraftsmanship, 50],
      [ITEM.giftOfProsperity, 50]
    ])
  },
  {
    id: 'airship-part',
    label: 'Airship Part',
    group: 'map-currency',
    source: 'Verdant Brink',
    check: currencyAmount(1500, CURRENCY.airshipPart, PACT_CURRENCY_SOURCES)
  },
  {
    id: 'lump-of-aurillium',
    label: 'Lump of Aurillium',
    group: 'map-currency',
    source: 'Auric Basin',
    check: currencyAmount(1500, CURRENCY.lumpOfAurillium, PACT_CURRENCY_SOURCES)
  },
  {
    id: 'ley-line-crystal',
    label: 'Ley Line Crystal',
    group: 'map-currency',
    source: 'Tangled Depths',
    check: currencyAmount(1500, CURRENCY.leyLineCrystal, PACT_CURRENCY_SOURCES)
  },
  {
    id: 'auric-ingot',
    label: 'Auric Ingot',
    group: 'map-currency',
    source: 'Auric Basin',
    check: itemAmount(30, [[ITEM.auricIngot], [ITEM.giftOfDedication, 5]])
  },
  {
    id: 'reclaimed-metal-plate',
    label: 'Reclaimed Metal Plate',
    group: 'map-currency',
    source: 'Verdant Brink',
    check: itemAmount(30, [[ITEM.reclaimedMetalPlate], [ITEM.giftOfDedication, 5]])
  },
  {
    id: 'chak-egg',
    label: 'Chak Egg',
    group: 'map-currency',
    source: 'Tangled Depths',
    check: itemAmount(30, [[ITEM.chakEgg], [ITEM.giftOfDedication, 5]])
  },
  {
    id: 'vicious-fang',
    label: 'Vicious Fang',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.viciousFang], ...MIGHT_T6_SOURCES])
  },
  {
    id: 'armored-scale',
    label: 'Armored Scale',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.armoredScale], ...MIGHT_T6_SOURCES])
  },
  {
    id: 'vicious-claw',
    label: 'Vicious Claw',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.viciousClaw], ...MIGHT_T6_SOURCES])
  },
  {
    id: 'ancient-bone',
    label: 'Ancient Bone',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.ancientBone], ...MIGHT_T6_SOURCES])
  },
  {
    id: 'vial-of-powerful-blood',
    label: 'Vial of Powerful Blood',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.vialOfPowerfulBlood], ...MAGIC_T6_SOURCES])
  },
  {
    id: 'powerful-venom-sac',
    label: 'Powerful Venom Sac',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.powerfulVenomSac], ...MAGIC_T6_SOURCES])
  },
  {
    id: 'elaborate-totem',
    label: 'Elaborate Totem',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.elaborateTotem], ...MAGIC_T6_SOURCES])
  },
  {
    id: 'pile-of-crystalline-dust',
    label: 'Pile of Crystalline Dust',
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(T6_PER_SET, [[ITEM.pileOfCrystallineDust], ...MAGIC_T6_SOURCES])
  }
]

export const PERFECTED_ENVOY_SET: LegendarySet = {
  kind: 'armor',
  id: 'perfected-envoy',
  title: 'Perfected Envoy',
  description: 'Raid set, forged in the Mystic Forge and time-gated by Legendary Insights.',
  expansion: 'Raids',
  summary:
    'Raid set, time-gated by Legendary Insights. Each piece = Refined Envoy piece + Gift of Prosperity + ' +
    'Gift of Prowess + Gift of Dedication, combined in the Mystic Forge.',
  phases: [
    {
      id: 'access',
      title: 'Access',
      steps: [
        {
          id: 'perfected-envoy.access.expansions',
          label: 'Own the expansions for the raids you will run (Heart of Thorns for the Envoy collections)',
          detail: 'Raids are the only source of Legendary Insights since the February 2026 raid update.',
          check: MANUAL
        },
        {
          id: 'perfected-envoy.access.lost-art',
          label: 'Kill a raid boss and consume The Lost Art of Armor Crafting',
          detail: 'Unlocks the Envoy Armor I collection.',
          check: MANUAL,
          wikiPath: 'The_Lost_Art_of_Armor_Crafting'
        }
      ]
    },
    {
      id: 'envoy-i',
      title: 'Envoy Armor I: Experimental Armor',
      steps: [
        {
          id: 'perfected-envoy.envoy-i.collection',
          label: 'Collect the 18 Envoy Armor I items',
          detail: 'Most drop from specific raid boss chests only while the collection is active.',
          check: { kind: 'achievement', ids: [ACHIEVEMENT.envoyArmorI] },
          wikiPath: 'Envoy_Armor_I:_Experimental_Armor',
          subSteps: ENVOY_ARMOR_I_ITEMS,
          etaResource: 'raid-collection'
        },
        {
          id: 'perfected-envoy.envoy-i.reward-weight',
          label: 'Open Chest of Experimental Armor: pick a weight you will NOT make legendary',
          detail: 'It is not the final precursor.',
          check: INFO
        }
      ]
    },
    {
      id: 'envoy-ii',
      title: 'Envoy Armor II: Refined Armor',
      steps: [
        {
          id: 'perfected-envoy.envoy-ii.collection',
          label: 'Collect the 14 aspected magical energy items',
          detail:
            "Unlocks after Envoy Armor I: talk to the Lion's Arch crafter for your discipline (Muireall, Giita or Hamil).",
          check: { kind: 'achievement', ids: [ACHIEVEMENT.envoyArmorII] },
          wikiPath: 'Envoy_Armor_II:_Refined_Armor',
          subSteps: ENVOY_ARMOR_II_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'perfected-envoy.envoy-ii.reward-weight',
          label: 'Open Chest of Refined Envoy Armor: choose the weight you want legendary',
          detail: 'This is your free first precursor set.',
          check: INFO
        }
      ]
    },
    {
      id: 'insights',
      title: 'Legendary Insights (time gate)',
      steps: [
        {
          id: 'perfected-envoy.insights.weekly',
          label: 'Clear every raid encounter, the daily raid bounties and the weekly quickplay achievement',
          detail:
            'Up to 78 Legendary Insights per week: 44 from weekly encounters, 28 from daily bounties, 6 from quickplay. Start in week 1: this is the critical path.',
          check: INFO
        },
        {
          id: 'perfected-envoy.insights.first-weight',
          label: 'Collect 150 Legendary Insights for the first weight',
          detail: '6 × 25 for Gifts of Prowess, 2 weeks at the full weekly cap.',
          check: currencyAmount(150, CURRENCY.legendaryInsight, [[ITEM.giftOfProwess, 25]]),
          wikiPath: 'Legendary_Insight'
        },
        {
          id: 'perfected-envoy.insights.extra-weights',
          label: 'Each extra weight needs 300 Legendary Insights',
          detail: '150 for 6 Envoy Insignias to craft Refined precursors + 150 for Prowess, 4 weeks at the full weekly cap.',
          check: INFO,
          wikiPath: 'Envoy_Insignia'
        }
      ]
    },
    {
      id: 'gifts',
      title: 'Gifts',
      steps: [
        {
          id: 'perfected-envoy.gifts.prowess',
          label: 'Gift of Prowess',
          detail: '25 Legendary Insights + Eldritch Scroll + 50 Obsidian Shards + Cube of Stabilized Dark Energy.',
          check: itemAmount(6, [[ITEM.giftOfProwess]]),
          wikiPath: 'Gift_of_Prowess'
        },
        {
          id: 'perfected-envoy.gifts.prosperity',
          label: 'Gift of Prosperity',
          detail: 'Gift of Craftsmanship + 15 Mystic Clovers + Condensed Might + Condensed Magic.',
          check: itemAmount(6, [[ITEM.giftOfProsperity]]),
          wikiPath: 'Gift_of_Prosperity'
        },
        {
          id: 'perfected-envoy.gifts.dedication',
          label: 'Gift of Dedication',
          detail: '5 Auric Ingots + 5 Reclaimed Metal Plates + 5 Chak Eggs + Gift of the Pact.',
          check: itemAmount(6, [[ITEM.giftOfDedication]]),
          wikiPath: 'Gift_of_Dedication'
        },
        {
          id: 'perfected-envoy.gifts.pact',
          label: 'Gift of the Pact',
          detail: 'Whispers Keeper: 250 Airship Parts + 250 Lumps of Aurillium + 250 Ley Line Crystals.',
          check: itemAmount(6, [[ITEM.giftOfThePact], [ITEM.giftOfDedication]]),
          wikiPath: 'Gift_of_the_Pact'
        },
        {
          id: 'perfected-envoy.gifts.craftsmanship',
          label: 'Gift of Craftsmanship',
          detail: '50 Provisioner Tokens each. Daily token limits make this a soft time gate.',
          check: itemAmount(6, [[ITEM.giftOfCraftsmanship], [ITEM.giftOfProsperity]]),
          wikiPath: 'Gift_of_Craftsmanship'
        }
      ]
    },
    {
      id: 'forge',
      title: 'Forge',
      steps: [
        {
          id: 'perfected-envoy.forge.pieces',
          label: 'Forge the six Perfected Envoy pieces in the Mystic Forge',
          detail: 'Refined Envoy piece + Prosperity + Prowess + Dedication.',
          check: { kind: 'legendary' },
          wikiPath: 'Perfected_Envoy_armor'
        },
        {
          id: 'perfected-envoy.forge.legendary-armorer',
          label: 'Achievement: Legendary Armorer',
          detail: 'Tracks the 18 unique Perfected Envoy skins.',
          check: { kind: 'achievement', ids: [ACHIEVEMENT.legendaryArmorer] }
        }
      ]
    }
  ],
  materials: MATERIALS,
  pieceRecipe: [
    { id: 'refined-envoy', label: 'Refined Envoy piece', kind: 'slot-item', itemIds: REFINED_ENVOY_BY_WEIGHT },
    { id: 'prosperity', label: 'Gift of Prosperity', kind: 'gift', variants: [{ itemId: ITEM.giftOfProsperity, slots: SLOTS }] },
    { id: 'prowess', label: 'Gift of Prowess', kind: 'gift', variants: [{ itemId: ITEM.giftOfProwess, slots: SLOTS }] },
    {
      id: 'dedication',
      label: 'Gift of Dedication',
      kind: 'gift',
      variants: [{ itemId: ITEM.giftOfDedication, slots: SLOTS }]
    }
  ],
  pieces: {
    light: { helm: 80248, shoulders: 80131, coat: 80190, gloves: 80111, leggings: 80356, boots: 80399 },
    medium: { helm: 80296, shoulders: 80145, coat: 80578, gloves: 80161, leggings: 80252, boots: 80281 },
    heavy: { helm: 80384, shoulders: 80435, coat: 80254, gloves: 80205, leggings: 80277, boots: 80557 }
  }
}
