import { MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'
import {
  forgeStep,
  itemMaterial,
  mysticTributeMaterials,
  mysticTributePhase,
  scaled
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  SHARED_ITEM,
  STELLA_RADIANS_ITEM as SR,
  TRIBUTE_ITEM,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import { GLIMMERING_RESIN_WEAPON_COLLECTOR_ITEMS } from '@shared/legendary/trinkets/stella-radians-collections.ts'
import type { LegendaryTrinket, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const GALDRA: Containers = [[SR.giftOfGaldra]]
const RESEARCH: Containers = [[SHARED_ITEM.giftOfResearch], ...GALDRA]
const SHADOWSTONES: Containers = [[SR.giftOfShadowstones]]
const FRAME: Containers = [[SR.shadowstoneContainmentFrame], ...SHADOWSTONES]
const SEER_RUNESTONES = 200

/** 2,500 of a common refined material for the Shadowstone Containment Frame. */
function frameMaterial(id: string, label: string, itemId: number): MaterialTarget {
  const containers = FRAME.map(([container]) => container)
  return itemMaterial({ id, label, group: 'crafting', source: 'Trading Post', itemId, amount: 2500, containers })
}

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  itemMaterial({
    id: 'shadowstone-fragment',
    label: 'Shadowstone Fragment',
    group: 'map-currency',
    source: "Eternity's Garden",
    itemId: SR.shadowstoneFragment,
    amount: 500,
    containers: [SR.shadowstoneOrb, SR.giftOfShadowstones]
  }),
  frameMaterial('mithril-ingot', 'Mithril Ingot', SR.mithrilIngot),
  frameMaterial('elder-wood-plank', 'Elder Wood Plank', SR.elderWoodPlank),
  frameMaterial('cured-thick-leather-square', 'Cured Thick Leather Square', SR.curedThickLeatherSquare),
  frameMaterial('bolt-of-silk', 'Bolt of Silk', SR.boltOfSilk),
  {
    id: 'mystic-runestone',
    label: 'Mystic Runestone',
    group: 'crafting',
    source: 'Miyani · 1 gold',
    check: itemAmount(SEER_RUNESTONES, [
      [SHARED_ITEM.mysticRunestone],
      [SR.seerRunestone],
      ...scaled(SHADOWSTONES, SEER_RUNESTONES)
    ])
  },
  {
    id: 'glob-of-ectoplasm',
    label: 'Glob of Ectoplasm',
    group: 'crafting',
    source: 'Trading Post',
    check: itemAmount(SEER_RUNESTONES * 10, [
      [ITEM.globOfEctoplasm],
      [SR.seerRunestone, 10],
      ...scaled(SHADOWSTONES, SEER_RUNESTONES * 10)
    ])
  },
  {
    id: 'research-note',
    label: 'Research Note',
    group: 'wallet',
    source: 'Salvaging crafted items',
    // 250 per Seer Runestone + 2,500 for the Hydrocatalytic Reagents in the Gift of Research.
    check: currencyAmount(SEER_RUNESTONES * 250 + 2500, TRINKET_CURRENCY.researchNote, [
      [SR.seerRunestone, 250],
      ...scaled(SHADOWSTONES, SEER_RUNESTONES * 250),
      [SR.hydrocatalyticReagent, 5],
      ...scaled(RESEARCH, 2500)
    ])
  },
  {
    id: 'karma',
    label: 'Karma',
    group: 'wallet',
    source: 'Wallet',
    check: currencyAmount(SEER_RUNESTONES * 35_000, TRINKET_CURRENCY.karma, [
      [SR.seerRunestone, 35_000],
      ...scaled(SHADOWSTONES, SEER_RUNESTONES * 35_000)
    ])
  },
  itemMaterial({
    id: 'thermocatalytic-reagent',
    label: 'Thermocatalytic Reagent',
    group: 'crafting',
    source: 'Master craftsmen · 1.5 silver',
    itemId: SR.thermocatalyticReagent,
    amount: 250,
    containers: RESEARCH.map(([id]) => id)
  }),
  itemMaterial({
    id: 'exotic-essence-of-luck',
    label: 'Exotic Essence of Luck',
    group: 'crafting',
    source: 'Salvaging exotics',
    itemId: SR.exoticEssenceOfLuck,
    amount: 250,
    containers: RESEARCH.map(([id]) => id)
  })
]

export const STELLA_RADIANS: LegendaryTrinket = {
  kind: 'trinket',
  id: 'stella-radians',
  title: 'Stella Radians',
  description: "Visions of Eternity accessory from Eternity's Garden, forged with a Mystic Tribute.",
  summary:
    'Visions of Eternity legendary accessory. Mystic Forge: Mystic Tribute + Gift of Galdra + Gift of Shadowstones + ' +
    'Vial of Liquid Shadowstone.',
  expansion: 'Visions of Eternity',
  itemId: TRINKET_ITEM.stellaRadians,
  trinketType: 'accessory',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'galdra', label: 'Gift of Galdra', itemIds: [SR.giftOfGaldra] },
    { id: 'shadowstones', label: 'Gift of Shadowstones', itemIds: [SR.giftOfShadowstones] },
    { id: 'vial', label: 'Vial of Liquid Shadowstone', itemIds: [SR.vialOfLiquidShadowstone] }
  ],
  phases: [
    {
      id: 'galdra',
      title: 'Gift of Galdra',
      steps: [
        {
          id: 'stella-radians.galdra.research',
          label: 'Gift of Research',
          detail: '250 Thermocatalytic Reagents + 500 Hydrocatalytic Reagents + 250 Exotic Essences of Luck.',
          check: itemAmount(1, RESEARCH),
          wikiPath: 'Gift_of_Research'
        },
        {
          id: 'stella-radians.galdra.mastery',
          label: "Eternity's Garden Mastery",
          detail: '36 map achievements; tier 4 rewards the Preserved Eidolon Hide.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.eternitysGardenMastery] },
          wikiPath: "Eternity's_Garden_Mastery"
        },
        {
          id: 'stella-radians.galdra.map',
          label: "Map-complete Eternity's Garden",
          detail: "Rewards the Gift of Eternity's Garden Exploration.",
          check: MANUAL
        },
        {
          id: 'stella-radians.galdra.forge-guard',
          label: "Forge Guard's Armor Collection",
          detail:
            "Unlock the six Forge Guard's armor skins from the Alliance Field Quartermaster → Gift of Regrowth. " +
            'Not visible in the API.',
          check: MANUAL,
          wikiPath: "Forge_Guard's_Armor_Collection"
        },
        {
          id: 'stella-radians.galdra.gift',
          label: 'Buy the Gift of Galdra from Historian Meliza',
          detail: 'Gift of Research + Preserved Eidolon Hide + exploration gift + Gift of Regrowth.',
          check: itemAmount(1, GALDRA),
          wikiPath: 'Gift_of_Galdra'
        }
      ]
    },
    {
      id: 'shadowstones',
      title: 'Gift of Shadowstones',
      steps: [
        {
          id: 'stella-radians.shadowstones.orb',
          label: 'Shadowstone Orb',
          detail: '500 Shadowstone Fragments from Historian Meliza.',
          check: itemAmount(1, [[SR.shadowstoneOrb], ...SHADOWSTONES]),
          wikiPath: 'Shadowstone_Orb'
        },
        {
          id: 'stella-radians.shadowstones.frame',
          label: 'Shadowstone Containment Frame',
          detail: '2,500 each of Mithril Ingot, Elder Wood Plank, Cured Thick Leather Square and Bolt of Silk.',
          check: itemAmount(1, FRAME),
          wikiPath: 'Shadowstone_Containment_Frame'
        },
        {
          id: 'stella-radians.shadowstones.resin',
          label: 'Glimmering Resin Weapon Collector',
          detail: 'Unlock all 17 Glimmering Resin weapon skins → Gift of Restoration.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.glimmeringResinWeaponCollector] },
          wikiPath: 'Glimmering_Resin_Weapon_Collector',
          subSteps: GLIMMERING_RESIN_WEAPON_COLLECTOR_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'stella-radians.shadowstones.seer',
          label: '200 Seer Runestones',
          detail: 'Each: Mystic Runestone + 10 Ecto + 250 Research Notes + 35,000 Karma.',
          check: itemAmount(SEER_RUNESTONES, [[SR.seerRunestone], ...scaled(SHADOWSTONES, SEER_RUNESTONES)]),
          wikiPath: 'Seer_Runestone'
        },
        {
          id: 'stella-radians.shadowstones.gift',
          label: 'Buy the Gift of Shadowstones from Steward Brizio',
          check: itemAmount(1, SHADOWSTONES),
          wikiPath: 'Gift_of_Shadowstones'
        }
      ]
    },
    {
      id: 'vial',
      title: 'Vial of Liquid Shadowstone',
      steps: [
        {
          id: 'stella-radians.vial.story',
          label: 'Vial of Liquid Shadowstone',
          detail: 'Reward of the story chapter "So It Is Written"; rebuy for 250 Shadowstone Fragments + 25 gold.',
          check: itemAmount(1, [[SR.vialOfLiquidShadowstone]]),
          wikiPath: 'Vial_of_Liquid_Shadowstone'
        }
      ]
    },
    mysticTributePhase('stella-radians'),
    {
      id: 'craft',
      title: 'Craft',
      steps: [forgeStep('stella-radians', 'Forge Stella Radians in the Mystic Forge', 'Stella_Radians')]
    }
  ],
  materials: MATERIALS
}
