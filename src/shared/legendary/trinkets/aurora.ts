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
  scaled,
  spiritShardMaterial
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  AURORA_ITEM,
  SHARED_ITEM,
  TRIBUTE_ITEM,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import {
  AURORA_II_EMPOWERING_ITEMS,
  CIN_BUSINESS_ITEMS,
  LESSONS_LEARNED_ITEMS,
  TOKEN_COLLECTOR_ITEMS
} from '@shared/legendary/trinkets/aurora-collections.ts'
import {
  AURORA_AWAKENING_ITEMS,
  BITTERFROST_FRONTIER_MASTER_ITEMS,
  BLOODSTONE_FEN_MASTER_ITEMS,
  DRACONIS_MONS_MASTER_ITEMS,
  EMBER_BAY_MASTER_ITEMS,
  LAKE_DORIC_MASTER_ITEMS,
  SIRENS_LANDING_MASTER_ITEMS
} from '@shared/legendary/trinkets/aurora-master-collections.ts'
import type { LegendaryTrinket, MaterialTarget, Step, SubStep } from '@shared/legendary/tracker-types.ts'

const SENTIENCE: Containers = [[AURORA_ITEM.giftOfSentience]]
const DRACONIC: Containers = [[AURORA_ITEM.giftOfDraconicMastery]]
const VALOR: Containers = [[AURORA_ITEM.giftOfValor], ...SENTIENCE]

/** `items` is the per-bit checklist, or just the size for collections the API reports without bits. */
function collection(
  key: string,
  label: string,
  achievementId: number,
  items: readonly SubStep[] | number,
  detail: string
): Step {
  return {
    id: `aurora.awakening.${key}`,
    label,
    detail,
    check: { kind: 'achievement', ids: [achievementId] },
    wikiPath: label.replace(/ /g, '_'),
    etaResource: 'collection-item',
    ...(typeof items === 'number' ? { collectionSize: items } : { subSteps: items })
  }
}

/** 250 of a LWS3 map currency, held inside Gift of Bloodstone Magic or Gift of Dragon Magic. */
function mapCurrency(id: string, label: string, itemId: number, gift: number, source: string): MaterialTarget {
  const containers = [gift, AURORA_ITEM.giftOfDraconicMastery]
  return itemMaterial({ id, label, group: 'map-currency', source, itemId, amount: 250, containers })
}

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  ...giftOfTheMistsMaterials(1, SENTIENCE),
  icyRunestoneMaterial(SENTIENCE),
  spiritShardMaterial(1, DRACONIC),
  {
    id: 'unbound-magic',
    label: 'Unbound Magic',
    group: 'wallet',
    source: 'LWS3 maps',
    check: currencyAmount(1000, TRINKET_CURRENCY.unboundMagic, [
      [AURORA_ITEM.sentientSeed, 1000],
      ...scaled(VALOR, 1000)
    ])
  },
  mapCurrency('blood-ruby', 'Blood Ruby', AURORA_ITEM.bloodRuby, AURORA_ITEM.giftOfBloodstoneMagic, 'Bloodstone Fen'),
  mapCurrency('jade-shard', 'Jade Shard', AURORA_ITEM.jadeShard, AURORA_ITEM.giftOfBloodstoneMagic, 'Lake Doric'),
  mapCurrency(
    'orrian-pearl',
    'Orrian Pearl',
    AURORA_ITEM.orrianPearl,
    AURORA_ITEM.giftOfBloodstoneMagic,
    "Siren's Landing"
  ),
  mapCurrency(
    'petrified-wood',
    'Petrified Wood',
    AURORA_ITEM.petrifiedWood,
    AURORA_ITEM.giftOfDragonMagic,
    'Ember Bay'
  ),
  mapCurrency(
    'fresh-winterberry',
    'Fresh Winterberry',
    AURORA_ITEM.freshWinterberry,
    AURORA_ITEM.giftOfDragonMagic,
    'Bitterfrost Frontier'
  ),
  mapCurrency(
    'fire-orchid-blossom',
    'Fire Orchid Blossom',
    AURORA_ITEM.fireOrchidBlossom,
    AURORA_ITEM.giftOfDragonMagic,
    'Draconis Mons'
  )
]

export const AURORA: LegendaryTrinket = {
  kind: 'trinket',
  id: 'aurora',
  title: 'Aurora',
  description: 'Living World Season 3 accessory, forged from four gifts after the Aurora collections.',
  summary:
    'Living World Season 3 legendary accessory. Mystic Forge: Spark of Sentience + Mystic Tribute + ' +
    'Gift of Sentience + Gift of Draconic Mastery.',
  expansion: 'Living World Season 3',
  itemId: TRINKET_ITEM.aurora,
  trinketType: 'accessory',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'spark', label: 'Spark of Sentience', itemIds: [AURORA_ITEM.sparkOfSentience] },
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'sentience', label: 'Gift of Sentience', itemIds: [AURORA_ITEM.giftOfSentience] },
    { id: 'draconic', label: 'Gift of Draconic Mastery', itemIds: [AURORA_ITEM.giftOfDraconicMastery] }
  ],
  phases: [
    {
      id: 'access',
      title: 'Access and converters',
      steps: [
        {
          id: 'aurora.access.lws3',
          label: 'Unlock all six Living World Season 3 episodes',
          check: MANUAL
        },
        collection(
          'conspiracy',
          'Conspiracy of Dunces',
          TRINKET_ACHIEVEMENT.conspiracyOfDunces,
          3,
          'Bloodstone Fen: find the White Mantle journals → Sentient Anomaly.'
        ),
        collection(
          'tokens',
          'Token Collector',
          TRINKET_ACHIEVEMENT.tokenCollector,
          TOKEN_COLLECTOR_ITEMS,
          'Ember Bay: 40 mursaat tokens → Sentient Aberration.'
        ),
        collection(
          'cin',
          'Cin Business',
          TRINKET_ACHIEVEMENT.cinBusiness,
          CIN_BUSINESS_ITEMS,
          'Lake Doric: 18 goods for Cin → Sentient Oddity.'
        ),
        collection(
          'lessons',
          'Lessons Learned',
          TRINKET_ACHIEVEMENT.lessonsLearned,
          LESSONS_LEARNED_ITEMS,
          'Draconis Mons: 14 Zinn recordings → Sentient Singularity.'
        ),
        {
          id: 'aurora.access.gleam',
          label: 'Forge the four converters into the Gleam of Sentience',
          check: itemAmount(1, [[AURORA_ITEM.gleamOfSentience]]),
          wikiPath: 'Gleam_of_Sentience'
        },
        {
          id: 'aurora.access.seed',
          label: 'Buy the Sentient Seed from the Gleam (1,000 Unbound Magic)',
          detail: 'Unlocks Aurora: Awakening.',
          check: itemAmount(1, [[AURORA_ITEM.sentientSeed], ...VALOR]),
          wikiPath: 'Sentient_Seed'
        }
      ]
    },
    {
      id: 'awakening',
      title: 'Collection: Aurora: Awakening',
      steps: [
        collection(
          'bloodstone-fen',
          'Bloodstone Fen Master',
          TRINKET_ACHIEVEMENT.bloodstoneFenMaster,
          BLOODSTONE_FEN_MASTER_ITEMS,
          'Rewards the Bloodstone Fen Hero.'
        ),
        collection(
          'ember-bay',
          'Ember Bay Master',
          TRINKET_ACHIEVEMENT.emberBayMaster,
          EMBER_BAY_MASTER_ITEMS,
          'Rewards the Ember Bay Hero.'
        ),
        collection(
          'bitterfrost',
          'Bitterfrost Frontier Master',
          TRINKET_ACHIEVEMENT.bitterfrostFrontierMaster,
          BITTERFROST_FRONTIER_MASTER_ITEMS,
          'Rewards the Bitterfrost Frontier Hero.'
        ),
        collection(
          'lake-doric',
          'Lake Doric Master',
          TRINKET_ACHIEVEMENT.lakeDoricMaster,
          LAKE_DORIC_MASTER_ITEMS,
          'Rewards the Lake Doric Hero.'
        ),
        collection(
          'draconis-mons',
          'Draconis Mons Master',
          TRINKET_ACHIEVEMENT.draconisMonsMaster,
          DRACONIS_MONS_MASTER_ITEMS,
          "Rewards the Draconis Mons Hero. The Wayfarer's Henge bit needs 16 days of Druid Runestones."
        ),
        collection(
          'sirens-landing',
          "Siren's Landing Master",
          TRINKET_ACHIEVEMENT.sirensLandingMaster,
          SIRENS_LANDING_MASTER_ITEMS,
          "Rewards the Siren's Landing Hero."
        ),
        {
          id: 'aurora.awakening.collection',
          label: 'Aurora: Awakening',
          detail: 'Sentient Seed plus the six Hero items → Gift of Valor.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.auroraAwakening] },
          wikiPath: 'Aurora:_Awakening',
          subSteps: AURORA_AWAKENING_ITEMS
        }
      ]
    },
    {
      id: 'empowering',
      title: 'Collection: Aurora II: Empowering',
      steps: [
        {
          id: 'aurora.empowering.electrum',
          label: '21 Xunlai Electrum Ingots',
          detail: 'Jeweler 400: 20 Silver + 10 Gold + 20 Platinum Ingot + 1 Lump of Mithrillium each.',
          check: itemAmount(21, [[AURORA_ITEM.xunlaiElectrumIngot], [AURORA_ITEM.sparkOfSentience, 21]]),
          wikiPath: 'Xunlai_Electrum_Ingot'
        },
        {
          id: 'aurora.empowering.collection',
          label: 'Aurora II: Empowering',
          detail: 'Use 21 mastery insights with an ingot in your inventory → Spark of Sentience.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.auroraEmpowering] },
          wikiPath: 'Aurora_II:_Empowering',
          subSteps: AURORA_II_EMPOWERING_ITEMS,
          etaResource: 'collection-item'
        }
      ]
    },
    {
      id: 'sentience',
      title: 'Gift of Sentience',
      steps: [
        ...giftOfEnergySteps('aurora', SENTIENCE),
        ...giftOfTheMistsSteps('aurora', 1, SENTIENCE),
        icyRunestonesStep('aurora', SENTIENCE),
        {
          id: 'aurora.sentience.gift',
          label: 'Forge the Gift of Sentience',
          detail: 'Gift of Energy + Gift of the Mists + 100 Icy Runestones + Gift of Valor.',
          check: itemAmount(1, SENTIENCE),
          wikiPath: 'Gift_of_Sentience'
        }
      ]
    },
    {
      id: 'draconic',
      title: 'Gift of Draconic Mastery',
      steps: [
        {
          id: 'aurora.draconic.bloodstone-magic',
          label: 'Buy the Gift of Bloodstone Magic',
          detail: '250 each of Blood Ruby, Jade Shard and Orrian Pearl from Miyani or a Mystic Forge Attendant.',
          check: itemAmount(1, [[AURORA_ITEM.giftOfBloodstoneMagic], ...DRACONIC]),
          wikiPath: 'Gift_of_Bloodstone_Magic'
        },
        {
          id: 'aurora.draconic.dragon-magic',
          label: 'Buy the Gift of Dragon Magic',
          detail: '250 each of Petrified Wood, Fresh Winterberry and Fire Orchid Blossom.',
          check: itemAmount(1, [[AURORA_ITEM.giftOfDragonMagic], ...DRACONIC]),
          wikiPath: 'Gift_of_Dragon_Magic'
        },
        {
          id: 'aurora.draconic.crystalline-ingot',
          label: 'Craft a Crystalline Ingot',
          detail: 'At 500: Crystalline Ore + Fulgurite + Glob of Ectoplasm + Amalgamated Gemstone.',
          check: itemAmount(1, [[SHARED_ITEM.crystallineIngot], ...DRACONIC]),
          wikiPath: 'Crystalline_Ingot'
        },
        bloodstoneShardStep('aurora', DRACONIC),
        {
          id: 'aurora.draconic.gift',
          label: 'Forge the Gift of Draconic Mastery',
          check: itemAmount(1, DRACONIC),
          wikiPath: 'Gift_of_Draconic_Mastery'
        }
      ]
    },
    mysticTributePhase('aurora'),
    { id: 'craft', title: 'Craft', steps: [forgeStep('aurora', 'Forge Aurora in the Mystic Forge', 'Aurora')] }
  ],
  materials: MATERIALS
}
