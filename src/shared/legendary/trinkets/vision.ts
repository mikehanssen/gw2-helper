import { MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import {
  bloodstoneShardStep,
  forgeStep,
  giftOfEnergySteps,
  giftOfTheMistsMaterials,
  giftOfTheMistsSteps,
  icyRunestoneMaterial,
  icyRunestonesStep,
  itemMaterial,
  mysticTributeMaterials,
  mysticTributePhase,
  spiritShardMaterial
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  SHARED_ITEM,
  TRIBUTE_ITEM,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM,
  TRINKET_MASTERY,
  VISION_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import {
  RIDING_SKYSCALES_ITEMS,
  VISIONS_OF_DRAGONFALL_ITEMS,
  VISIONS_OF_ISTAN_ITEMS,
  VISIONS_OF_JAHAI_ITEMS,
  VISIONS_OF_KOURNA_ITEMS,
  VISIONS_OF_SANDSWEPT_ISLES_ITEMS,
  VISIONS_OF_THUNDERHEAD_PEAKS_ITEMS,
  VISION_I_AWAKENING_ITEMS
} from '@shared/legendary/trinkets/vision-collections.ts'
import type { LegendaryTrinket, MaterialTarget, Step, SubStep } from '@shared/legendary/tracker-types.ts'

const PRESCIENCE: Containers = [[VISION_ITEM.giftOfPrescience]]
const ARID: Containers = [[VISION_ITEM.giftOfAridMastery]]

/** Index of "Rift Repair" in the Skyscale mastery's levels array. */
const SKYSCALE_RIFT_REPAIR_LEVEL = 1

/** Each "Visions of" collection has seven items, one of them recorded with a Memory Essence Encapsulator. */
function visionsCollection(key: string, map: string, achievementId: number, subSteps: readonly SubStep[]): Step {
  return {
    id: `vision.awakening.${key}`,
    label: `Visions of ${map}`,
    detail: 'Seven items; the "Vision of Enemies" one needs a Memory Essence Encapsulator held during the map meta.',
    check: { kind: 'achievement', ids: [achievementId] },
    wikiPath: `Visions_of_${map.replace(/ /g, '_')}`,
    subSteps,
    etaResource: 'collection-item'
  }
}

/** 100 of a LWS4 map currency inside Gift of Crystalline Magic or Gift of Ephemeral Magic. */
function mapCurrency(id: string, label: string, itemId: number, gift: number, source: string): MaterialTarget {
  const containers = [gift, VISION_ITEM.giftOfAridMastery]
  return itemMaterial({ id, label, group: 'map-currency', source, itemId, amount: 100, containers })
}

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  ...giftOfTheMistsMaterials(1, PRESCIENCE),
  icyRunestoneMaterial(PRESCIENCE),
  spiritShardMaterial(1, ARID),
  itemMaterial({
    id: 'funerary-incense',
    label: 'Funerary Incense',
    group: 'crafting',
    source: 'Primeval Steward · PoF heart vendors',
    itemId: SHARED_ITEM.funeraryIncense,
    amount: 100,
    containers: [VISION_ITEM.giftOfAridMastery]
  }),
  {
    id: 'volatile-magic',
    label: 'Volatile Magic',
    group: 'wallet',
    source: 'LWS4 maps',
    check: currencyAmount(100, TRINKET_CURRENCY.volatileMagic, [
      [VISION_ITEM.tranceStone, 100],
      [VISION_ITEM.shatteredGiftOfPrescience, 100],
      [VISION_ITEM.giftOfPrescience, 100]
    ])
  },
  mapCurrency(
    'kralkatite-ore',
    'Kralkatite Ore',
    VISION_ITEM.kralkatiteOre,
    VISION_ITEM.giftOfCrystallineMagic,
    'Domain of Istan'
  ),
  mapCurrency(
    'difluorite-crystal',
    'Difluorite Crystal',
    VISION_ITEM.difluoriteCrystal,
    VISION_ITEM.giftOfCrystallineMagic,
    'Sandswept Isles'
  ),
  mapCurrency(
    'inscribed-shard',
    'Inscribed Shard',
    VISION_ITEM.inscribedShard,
    VISION_ITEM.giftOfCrystallineMagic,
    'Domain of Kourna'
  ),
  mapCurrency(
    'lump-of-mistonium',
    'Lump of Mistonium',
    VISION_ITEM.lumpOfMistonium,
    VISION_ITEM.giftOfEphemeralMagic,
    'Jahai Bluffs'
  ),
  mapCurrency(
    'branded-mass',
    'Branded Mass',
    VISION_ITEM.brandedMass,
    VISION_ITEM.giftOfEphemeralMagic,
    'Thunderhead Peaks'
  ),
  mapCurrency(
    'mistborn-mote',
    'Mistborn Mote',
    VISION_ITEM.mistbornMote,
    VISION_ITEM.giftOfEphemeralMagic,
    'Dragonfall'
  )
]

export const VISION: LegendaryTrinket = {
  kind: 'trinket',
  id: 'vision',
  title: 'Vision',
  description: 'Living World Season 4 accessory, forged from four gifts after the Vision collections.',
  summary:
    'Living World Season 4 legendary accessory. Mystic Forge: Glimpse + Mystic Tribute + Gift of Prescience + ' +
    'Gift of Arid Mastery.',
  expansion: 'Living World Season 4',
  itemId: TRINKET_ITEM.vision,
  trinketType: 'accessory',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'glimpse', label: 'Glimpse', itemIds: [VISION_ITEM.glimpse] },
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'prescience', label: 'Gift of Prescience', itemIds: [VISION_ITEM.giftOfPrescience] },
    { id: 'arid', label: 'Gift of Arid Mastery', itemIds: [VISION_ITEM.giftOfAridMastery] }
  ],
  phases: [
    {
      id: 'access',
      title: 'Access',
      steps: [
        { id: 'vision.access.lws4', label: 'Unlock all six Living World Season 4 episodes', check: MANUAL },
        {
          id: 'vision.access.skyscale',
          label: 'Riding Skyscales',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.ridingSkyscales] },
          wikiPath: 'Riding_Skyscales',
          subSteps: RIDING_SKYSCALES_ITEMS
        },
        {
          id: 'vision.access.rift-repair',
          label: 'Train Skyscale: Rift Repair',
          check: { kind: 'mastery', masteryId: TRINKET_MASTERY.skyscale, level: SKYSCALE_RIFT_REPAIR_LEVEL },
          wikiPath: 'Rift_Repair'
        },
        {
          id: 'vision.access.trance-stone',
          label: 'Buy a Trance Stone from a Volatile Magic collector',
          detail: '100 Volatile Magic. Unlocks Vision I: Awakening.',
          check: itemAmount(1, [
            [VISION_ITEM.tranceStone],
            [VISION_ITEM.shatteredGiftOfPrescience],
            [VISION_ITEM.giftOfPrescience]
          ]),
          wikiPath: 'Trance_Stone'
        }
      ]
    },
    {
      id: 'awakening',
      title: 'Collection: Vision I: Awakening',
      steps: [
        visionsCollection('istan', 'Istan', TRINKET_ACHIEVEMENT.visionsOfIstan, VISIONS_OF_ISTAN_ITEMS),
        visionsCollection(
          'sandswept',
          'Sandswept Isles',
          TRINKET_ACHIEVEMENT.visionsOfSandsweptIsles,
          VISIONS_OF_SANDSWEPT_ISLES_ITEMS
        ),
        visionsCollection('kourna', 'Kourna', TRINKET_ACHIEVEMENT.visionsOfKourna, VISIONS_OF_KOURNA_ITEMS),
        visionsCollection('jahai', 'Jahai', TRINKET_ACHIEVEMENT.visionsOfJahai, VISIONS_OF_JAHAI_ITEMS),
        visionsCollection(
          'thunderhead',
          'Thunderhead Peaks',
          TRINKET_ACHIEVEMENT.visionsOfThunderheadPeaks,
          VISIONS_OF_THUNDERHEAD_PEAKS_ITEMS
        ),
        visionsCollection('dragonfall', 'Dragonfall', TRINKET_ACHIEVEMENT.visionsOfDragonfall, VISIONS_OF_DRAGONFALL_ITEMS),
        {
          id: 'vision.awakening.collection',
          label: 'Vision I: Awakening',
          detail: 'Complete the six collections above → Shattered Gift of Prescience.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.visionAwakening] },
          wikiPath: 'Vision_I:_Awakening',
          subSteps: VISION_I_AWAKENING_ITEMS
        }
      ]
    },
    {
      id: 'farsight',
      title: 'Collection: Vision II: Farsight',
      steps: [
        {
          id: 'vision.farsight.collection',
          label: 'Vision II: Farsight',
          detail: '/kneel for 15 seconds at 20 of the 24 LWS4 mastery insights → Glimpse.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.visionFarsight] },
          wikiPath: 'Vision_II:_Farsight',
          etaResource: 'collection-item',
          collectionSize: 20
        }
      ]
    },
    {
      id: 'prescience',
      title: 'Gift of Prescience',
      steps: [
        ...giftOfEnergySteps('vision', PRESCIENCE),
        ...giftOfTheMistsSteps('vision', 1, PRESCIENCE),
        icyRunestonesStep('vision', PRESCIENCE),
        {
          id: 'vision.prescience.gift',
          label: 'Forge the Gift of Prescience',
          detail: 'Gift of Energy + Gift of the Mists + 100 Icy Runestones + Shattered Gift of Prescience.',
          check: itemAmount(1, PRESCIENCE),
          wikiPath: 'Gift_of_Prescience'
        }
      ]
    },
    {
      id: 'arid',
      title: 'Gift of Arid Mastery',
      steps: [
        {
          id: 'vision.arid.crystalline-magic',
          label: 'Forge the Gift of Crystalline Magic',
          detail: '100 each of Kralkatite Ore, Difluorite Crystal and Inscribed Shard + Bottle of Elonian Wine.',
          check: itemAmount(1, [[VISION_ITEM.giftOfCrystallineMagic], ...ARID]),
          wikiPath: 'Gift_of_Crystalline_Magic'
        },
        {
          id: 'vision.arid.ephemeral-magic',
          label: 'Forge the Gift of Ephemeral Magic',
          detail: '100 each of Lump of Mistonium, Branded Mass and Mistborn Mote + Bottle of Elonian Wine.',
          check: itemAmount(1, [[VISION_ITEM.giftOfEphemeralMagic], ...ARID]),
          wikiPath: 'Gift_of_Ephemeral_Magic'
        },
        {
          id: 'vision.arid.incense',
          label: '100 Funerary Incense',
          check: itemAmount(100, [[SHARED_ITEM.funeraryIncense], [VISION_ITEM.giftOfAridMastery, 100]]),
          wikiPath: 'Funerary_Incense'
        },
        bloodstoneShardStep('vision', ARID),
        {
          id: 'vision.arid.gift',
          label: 'Forge the Gift of Arid Mastery',
          check: itemAmount(1, ARID),
          wikiPath: 'Gift_of_Arid_Mastery'
        }
      ]
    },
    mysticTributePhase('vision'),
    { id: 'craft', title: 'Craft', steps: [forgeStep('vision', 'Forge Vision in the Mystic Forge', 'Vision')] }
  ],
  materials: MATERIALS
}
