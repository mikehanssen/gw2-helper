import { INFO, MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import {
  ACHIEVEMENT,
  AMALGAMATED_RIFT_ESSENCE_RECIPE,
  CURRENCY,
  ITEM,
  ARCANUM_BY_SLOT,
  ARCANUM_ITEM_IDS,
  MASTERY,
  OBSIDIAN_ARMOR_CRAFTING_LEVEL,
  OBSIDIAN_ARMOR_RECIPES
} from '@shared/legendary/gw2-ids.ts'
import {
  ASTRAL_BEARING_ITEMS,
  ASTRAL_FOOTPRINTS_ITEMS,
  ASTRAL_GIFTS_ITEMS,
  ASTRAL_GRASP_ITEMS,
  ASTRAL_HEARTBEAT_ITEMS,
  ASTRAL_STRIDE_ITEMS,
  ASTRAL_THOUGHT_ITEMS,
  QUALITY_ARMOR_SKINS
} from '@shared/legendary/sets/obsidian-collections.ts'
import { SLOTS } from '@shared/legendary/tracker-types.ts'
import type { LegendarySet, MaterialTarget, Step, SubStep } from '@shared/legendary/tracker-types.ts'

/** Each Arcanum collection: three armor skins for the slot plus the Lifeblood of a Kryptis boss. */
function arcanumStep(
  key: string,
  name: string,
  slot: string,
  achievementId: number,
  subSteps: readonly SubStep[]
): Step {
  return {
    id: `obsidian.precursors.arcanum-${key}`,
    label: `Arcanum collection: ${name} (${slot})`,
    detail: 'Unlock the Astral Ward, Rift Hunter and Oneiros-Spun skins for this slot, then defeat the boss.',
    check: { kind: 'achievement', ids: [achievementId] },
    wikiPath: name.replace(' ', '_'),
    subSteps,
    etaResource: 'collection-item'
  }
}

const PERSISTENCE_SOURCES = [
  [ITEM.giftOfPersistence, 250],
  [ITEM.giftOfTheAstralWard, 250],
  [ITEM.giftOfStormySkies, 250]
] as const

/** Each Condensed gift holds 100 of each of its four T6 materials. */
const MIGHT_T6_SOURCES = [
  [ITEM.giftOfCondensedMight, 100],
  [ITEM.giftOfMightyProsperity, 100]
] as const
const MAGIC_T6_SOURCES = [
  [ITEM.giftOfCondensedMagic, 100],
  [ITEM.giftOfMagicalProsperity, 100]
] as const

const T6_PER_SET = 300

const MATERIALS: readonly MaterialTarget[] = [
  {
    id: 'mystic-clover',
    label: 'Mystic Clover',
    group: 'crafting',
    source: 'Mystic Forge',
    check: itemAmount(54, [
      [ITEM.mysticClover],
      [ITEM.giftOfMagicalProsperity, 9],
      [ITEM.giftOfMightyProsperity, 9]
    ])
  },
  {
    id: 'amalgamated-rift-essence',
    label: 'Amalgamated Rift Essence',
    group: 'crafting',
    source: 'Crafted · from Rift Essences',
    check: itemAmount(72, [[ITEM.amalgamatedRiftEssence], [ITEM.giftOfExpertise, 12]])
  },
  {
    id: 'glob-of-ectoplasm',
    label: 'Glob of Ectoplasm (for Rift Essences)',
    group: 'crafting',
    source: 'Trading Post · for Rift Essences',
    check: itemAmount(3600, [
      [ITEM.globOfEctoplasm],
      [ITEM.amalgamatedRiftEssence, 50],
      [ITEM.giftOfExpertise, 600]
    ])
  },
  {
    id: 'obsidian-shard',
    label: 'Obsidian Shard',
    group: 'crafting',
    source: 'Karma vendors',
    check: itemAmount(300, [[ITEM.obsidianShard], [ITEM.giftOfExpertise, 50]])
  },
  {
    id: 'spirit-shard',
    label: 'Spirit Shard',
    group: 'wallet',
    source: 'Wallet',
    check: currencyAmount(300, CURRENCY.spiritShard, [
      [ITEM.eldritchScroll, 50],
      [ITEM.giftOfExpertise, 50]
    ])
  },
  {
    id: 'provisioner-token',
    label: 'Provisioner Token',
    group: 'wallet',
    source: 'Faction Provisioners',
    check: currencyAmount(300, CURRENCY.provisionerToken, [
      [ITEM.giftOfCraftsmanship, 50],
      [ITEM.giftOfMagicalProsperity, 50],
      [ITEM.giftOfMightyProsperity, 50]
    ])
  },
  {
    id: 'ancient-coin',
    label: 'Ancient Coin',
    group: 'wallet',
    source: 'Wallet · SotO',
    check: currencyAmount(1500, CURRENCY.ancientCoin, PERSISTENCE_SOURCES)
  },
  {
    id: 'static-charge',
    label: 'Static Charge',
    group: 'map-currency',
    source: 'Skywatch Archipelago',
    check: currencyAmount(1500, CURRENCY.staticCharge, PERSISTENCE_SOURCES)
  },
  {
    id: 'pinch-of-stardust',
    label: 'Pinch of Stardust',
    group: 'map-currency',
    source: 'Amnytas',
    check: currencyAmount(1500, CURRENCY.pinchOfStardust, PERSISTENCE_SOURCES)
  },
  {
    id: 'calcified-gasp',
    label: 'Calcified Gasp',
    group: 'map-currency',
    source: 'Inner Nayos',
    check: currencyAmount(1500, CURRENCY.calcifiedGasp, PERSISTENCE_SOURCES)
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

export const OBSIDIAN_SET: LegendarySet = {
  kind: 'armor',
  id: 'obsidian',
  title: 'Obsidian',
  description: "Secrets of the Obscure open-world set, crafted at 500 in the Wizard's Tower.",
  expansion: 'Secrets of the Obscure',
  summary:
    'Secrets of the Obscure open-world set. Each piece = Arcanum + Gift of Expertise + Gift of Magical/Mighty ' +
    "Prosperity + Gift of Stormy Skies, crafted at 500 in the Wizard's Tower.",
  phases: [
    {
      id: 'access',
      title: 'Access and account setup',
      steps: [
        {
          id: 'obsidian.access.soto',
          label: "Own Secrets of the Obscure and unlock the Wizard's Tower and all three maps",
          detail: 'Skywatch Archipelago, Amnytas and Inner Nayos.',
          check: MANUAL
        },
        {
          id: 'obsidian.access.crafting',
          label: 'Raise the armor crafting discipline for this weight to 500',
          detail: 'Armorsmith (heavy), Leatherworker (medium) or Tailor (light). Without it, Lyhr crafts for +10 Globs of Ectoplasm per item.',
          check: { kind: 'crafting', rating: 500 },
          skip: { label: 'Skip, use Lyhr' }
        },
        {
          id: 'obsidian.access.essence-recipe',
          label: 'Buy Recipe: Amalgamated Rift Essence from Lyhr',
          detail: 'Account-wide, 50 silver. The Obsidian gifts themselves are Mystic Forge combinations and need no recipe.',
          check: { kind: 'recipe', ids: [AMALGAMATED_RIFT_ESSENCE_RECIPE] },
          wikiPath: 'Recipe:_Amalgamated_Rift_Essence'
        }
      ]
    },
    {
      id: 'masteries',
      title: 'Masteries',
      steps: [
        {
          id: 'obsidian.masteries.armor-crafting',
          label: 'Train Astral Ward to tier 5: Obsidian Armor Crafting',
          check: { kind: 'mastery', masteryId: MASTERY.astralWard, level: OBSIDIAN_ARMOR_CRAFTING_LEVEL },
          wikiPath: 'Obsidian_Armor_Crafting'
        },
        {
          id: 'obsidian.masteries.recipe',
          label: 'Buy Recipe: Legendary Obsidian Armor from Lyhr',
          check: { kind: 'recipe', ids: OBSIDIAN_ARMOR_RECIPES },
          wikiPath: 'Recipe:_Legendary_Obsidian_Armor'
        }
      ]
    },
    {
      id: 'collection',
      title: 'Collection: A Legendary Path: Astral Gifts',
      steps: [
        {
          id: 'obsidian.collection.astral-gifts',
          label: 'Work through A Legendary Path: Astral Gifts',
          detail: 'Doubles as a checklist. Items count once each, but you need one of most per piece.',
          check: { kind: 'achievement', ids: [ACHIEVEMENT.legendaryPathAstralGifts] },
          wikiPath: 'A_Legendary_Path:_Astral_Gifts',
          subSteps: ASTRAL_GIFTS_ITEMS
        }
      ]
    },
    {
      id: 'precursors',
      title: 'Precursors (Arcanums)',
      steps: [
        arcanumStep('thought', 'Astral Thought', 'head', ACHIEVEMENT.astralThought, ASTRAL_THOUGHT_ITEMS),
        arcanumStep('bearing', 'Astral Bearing', 'shoulders', ACHIEVEMENT.astralBearing, ASTRAL_BEARING_ITEMS),
        arcanumStep('heartbeat', 'Astral Heartbeat', 'chest', ACHIEVEMENT.astralHeartbeat, ASTRAL_HEARTBEAT_ITEMS),
        arcanumStep('grasp', 'Astral Grasp', 'gloves', ACHIEVEMENT.astralGrasp, ASTRAL_GRASP_ITEMS),
        arcanumStep('stride', 'Astral Stride', 'legs', ACHIEVEMENT.astralStride, ASTRAL_STRIDE_ITEMS),
        arcanumStep('footprints', 'Astral Footprints', 'boots', ACHIEVEMENT.astralFootprints, ASTRAL_FOOTPRINTS_ITEMS),
        {
          id: 'obsidian.precursors.buy-arcanums',
          label: 'Buy the six Arcanums from Lyhr',
          detail: 'Each costs a Lesser Vision Crystal and unlocks once its collection above is complete.',
          check: itemAmount(6, ARCANUM_ITEM_IDS.map((id) => [id] as const)),
          wikiPath: 'Lesser_Vision_Crystal'
        },
        {
          id: 'obsidian.precursors.purified-warning',
          label: 'Do not refine more Amalgamated Rift Essence into Purified Rift Essence than you need',
          detail: 'The conversion cannot be reverted.',
          check: INFO
        }
      ]
    },
    {
      id: 'map-gifts',
      title: 'Map gifts',
      steps: [
        {
          id: 'obsidian.map-gifts.map-completion',
          label: 'Reach 100% map completion in Skywatch Archipelago, Amnytas and Inner Nayos',
          detail: 'Each map rewards its first map gift. The API does not expose map completion.',
          check: MANUAL
        },
        {
          id: 'obsidian.map-gifts.skywatch',
          label: 'Gift of Skywatch Archipelago',
          detail: 'Repeat via Illuminating Skywatch Archipelago or buy from Gharr Leadclaw.',
          check: itemAmount(6, [
            [ITEM.giftOfSkywatchArchipelago],
            [ITEM.giftOfTheAstralWard],
            [ITEM.giftOfStormySkies]
          ]),
          wikiPath: 'Gift_of_Skywatch_Archipelago'
        },
        {
          id: 'obsidian.map-gifts.amnytas',
          label: 'Gift of Amnytas',
          check: itemAmount(6, [[ITEM.giftOfAmnytas], [ITEM.giftOfTheAstralWard], [ITEM.giftOfStormySkies]]),
          wikiPath: 'Gift_of_Amnytas'
        },
        {
          id: 'obsidian.map-gifts.inner-nayos',
          label: 'Gift of Inner Nayos',
          check: itemAmount(6, [[ITEM.giftOfInnerNayos], [ITEM.giftOfTheAstralWard], [ITEM.giftOfStormySkies]]),
          wikiPath: 'Gift_of_Inner_Nayos'
        },
        {
          id: 'obsidian.map-gifts.persistence',
          label: 'Gift of Persistence',
          detail: 'Lyhr: 250 each of Ancient Coin, Static Charge, Pinch of Stardust and Calcified Gasp.',
          check: itemAmount(6, [[ITEM.giftOfPersistence], [ITEM.giftOfTheAstralWard], [ITEM.giftOfStormySkies]]),
          wikiPath: 'Gift_of_Persistence'
        },
        {
          id: 'obsidian.map-gifts.astral-ward',
          label: 'Combine all four into Gift of the Astral Ward',
          check: itemAmount(6, [[ITEM.giftOfTheAstralWard], [ITEM.giftOfStormySkies]]),
          wikiPath: 'Gift_of_the_Astral_Ward'
        },
        {
          id: 'obsidian.map-gifts.stormy-skies',
          label: 'Gift of Stormy Skies',
          detail: 'Gift of the Astral Ward + 5 Cases of Captured Lightning + 5 Pouches of Stardust + 5 Clots of Congealed Screams.',
          check: itemAmount(6, [[ITEM.giftOfStormySkies]]),
          wikiPath: 'Gift_of_Stormy_Skies'
        }
      ]
    },
    {
      id: 'generic-gifts',
      title: 'Generic gifts',
      steps: [
        {
          id: 'obsidian.generic-gifts.expertise',
          label: 'Gift of Expertise',
          detail: '12 Amalgamated Rift Essences + Eldritch Scroll + 50 Obsidian Shards + Cube of Stabilized Dark Energy.',
          check: itemAmount(6, [[ITEM.giftOfExpertise]]),
          wikiPath: 'Gift_of_Expertise'
        },
        {
          id: 'obsidian.generic-gifts.condensed-might',
          label: 'Gift of Condensed Might',
          check: itemAmount(3, [[ITEM.giftOfCondensedMight], [ITEM.giftOfMightyProsperity]]),
          wikiPath: 'Gift_of_Condensed_Might'
        },
        {
          id: 'obsidian.generic-gifts.condensed-magic',
          label: 'Gift of Condensed Magic',
          check: itemAmount(3, [[ITEM.giftOfCondensedMagic], [ITEM.giftOfMagicalProsperity]]),
          wikiPath: 'Gift_of_Condensed_Magic'
        },
        {
          id: 'obsidian.generic-gifts.research',
          label: 'Gift of Research',
          check: itemAmount(6, [
            [ITEM.giftOfResearch],
            [ITEM.giftOfMagicalProsperity],
            [ITEM.giftOfMightyProsperity]
          ]),
          wikiPath: 'Gift_of_Research'
        },
        {
          id: 'obsidian.generic-gifts.craftsmanship',
          label: 'Gift of Craftsmanship',
          detail: '50 Provisioner Tokens each.',
          check: itemAmount(6, [
            [ITEM.giftOfCraftsmanship],
            [ITEM.giftOfMagicalProsperity],
            [ITEM.giftOfMightyProsperity]
          ]),
          wikiPath: 'Gift_of_Craftsmanship'
        },
        {
          id: 'obsidian.generic-gifts.mighty-prosperity',
          label: 'Gift of Mighty Prosperity (gloves, legs, boots)',
          detail: '9 Mystic Clovers + Condensed Might + Research + Craftsmanship.',
          check: itemAmount(3, [[ITEM.giftOfMightyProsperity]]),
          wikiPath: 'Gift_of_Mighty_Prosperity'
        },
        {
          id: 'obsidian.generic-gifts.magical-prosperity',
          label: 'Gift of Magical Prosperity (head, shoulders, chest)',
          detail: '9 Mystic Clovers + Condensed Magic + Research + Craftsmanship.',
          check: itemAmount(3, [[ITEM.giftOfMagicalProsperity]]),
          wikiPath: 'Gift_of_Magical_Prosperity'
        }
      ]
    },
    {
      id: 'craft',
      title: 'Craft',
      steps: [
        {
          id: 'obsidian.craft.pieces',
          label: "Craft the six Obsidian pieces in the Wizard's Tower",
          detail: 'Arcanum + Expertise + Prosperity + Stormy Skies.',
          check: { kind: 'legendary' },
          wikiPath: 'Obsidian_armor'
        },
        {
          id: 'obsidian.craft.quality-armor',
          label: "Achievement: That's Quality Armor",
          detail: 'Tracks all 18 Obsidian skins across weights.',
          check: { kind: 'achievement', ids: [ACHIEVEMENT.thatsQualityArmor] },
          subSteps: QUALITY_ARMOR_SKINS
        },
        {
          id: 'obsidian.craft.suffused',
          label: 'Optional: upgrade to Suffused Obsidian',
          detail: "Bought from Junior Archivist's Aide Conri.",
          check: MANUAL,
          wikiPath: 'Suffused_Obsidian_armor'
        }
      ]
    }
  ],
  materials: MATERIALS,
  pieceRecipe: [
    {
      id: 'arcanum',
      label: 'Arcanum',
      kind: 'slot-item',
      itemIds: { light: ARCANUM_BY_SLOT, medium: ARCANUM_BY_SLOT, heavy: ARCANUM_BY_SLOT }
    },
    { id: 'expertise', label: 'Gift of Expertise', kind: 'gift', variants: [{ itemId: ITEM.giftOfExpertise, slots: SLOTS }] },
    {
      id: 'prosperity',
      label: 'Gift of Magical / Mighty Prosperity',
      kind: 'gift',
      // Magical for head, shoulders and chest; Mighty for gloves, legs and boots.
      variants: [
        { itemId: ITEM.giftOfMagicalProsperity, slots: ['helm', 'shoulders', 'coat'] },
        { itemId: ITEM.giftOfMightyProsperity, slots: ['gloves', 'leggings', 'boots'] }
      ]
    },
    {
      id: 'stormy-skies',
      label: 'Gift of Stormy Skies',
      kind: 'gift',
      variants: [{ itemId: ITEM.giftOfStormySkies, slots: SLOTS }]
    }
  ],
  pieces: {
    light: { helm: 101516, shoulders: 101462, coat: 101499, gloves: 101536, leggings: 101501, boots: 101535 },
    medium: { helm: 101614, shoulders: 101645, coat: 101556, gloves: 101570, leggings: 101579, boots: 101602 },
    heavy: { helm: 101544, shoulders: 101551, coat: 101521, gloves: 101609, leggings: 101568, boots: 101460 }
  }
}
