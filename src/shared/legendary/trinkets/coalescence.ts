import { MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { CURRENCY } from '@shared/legendary/gw2-ids.ts'
import {
  bloodstoneShardStep,
  forgeStep,
  itemMaterial,
  mysticTributeMaterials,
  mysticTributePhase,
  scaled,
  spiritShardMaterial
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  COALESCENCE_ITEM,
  SHARED_ITEM,
  TRIBUTE_ITEM,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM,
  TRINKET_MASTERY
} from '@shared/legendary/trinkets/trinket-ids.ts'
import {
  COALESCENCE_III_CULMINATION_ITEMS,
  COALESCENCE_II_THE_GIFT_ITEMS,
  COALESCENCE_I_UNBRIDLED_ITEMS
} from '@shared/legendary/trinkets/coalescence-collections.ts'
import type { LegendaryTrinket, MaterialTarget, Step } from '@shared/legendary/tracker-types.ts'

const COMPASSION: Containers = [[COALESCENCE_ITEM.giftOfCompassion]]
const DESERT_MASTERY: Containers = [[COALESCENCE_ITEM.giftOfDesertMastery], ...COMPASSION]

/** Highest level of each mount mastery (0-based index into /v2/masteries levels). */
const MOUNT_MASTERIES = [
  { key: 'raptor', label: 'Raptor: Ravenous Discipline', masteryId: TRINKET_MASTERY.raptor, level: 3 },
  { key: 'springer', label: 'Springer: Masterful Descent', masteryId: TRINKET_MASTERY.springer, level: 3 },
  { key: 'skimmer', label: 'Skimmer: Nimble Benevolence', masteryId: TRINKET_MASTERY.skimmer, level: 3 },
  { key: 'jackal', label: 'Jackal: Adroit Evasion', masteryId: TRINKET_MASTERY.jackal, level: 3 }
] as const

const mountSteps: Step[] = MOUNT_MASTERIES.map((mount) => ({
  id: `coalescence.compassion.mastery-${mount.key}`,
  label: `Train ${mount.label}`,
  detail: 'Unlocks buying the mount spirit for the Gift of the Rider.',
  check: { kind: 'mastery', masteryId: mount.masteryId, level: mount.level }
}))

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  spiritShardMaterial(1, DESERT_MASTERY),
  {
    id: 'legendary-insight',
    label: 'Legendary Insight',
    group: 'wallet',
    source: 'Raids',
    check: currencyAmount(150, CURRENCY.legendaryInsight, [[COALESCENCE_ITEM.giftOfCompassion, 150]])
  },
  itemMaterial({
    id: 'funerary-incense',
    label: 'Funerary Incense',
    group: 'crafting',
    source: 'Primeval Steward · PoF heart vendors',
    itemId: SHARED_ITEM.funeraryIncense,
    amount: 250,
    containers: [COALESCENCE_ITEM.giftOfDesertMastery, COALESCENCE_ITEM.giftOfCompassion]
  }),
  itemMaterial({
    id: 'ball-of-dark-energy',
    label: 'Ball of Dark Energy',
    group: 'crafting',
    source: 'Salvage ascended gear',
    itemId: SHARED_ITEM.ballOfDarkEnergy,
    amount: 6,
    containers: [COALESCENCE_ITEM.giftOfCompassion]
  }),
  {
    id: 'elegy-mosaic',
    label: 'Elegy Mosaic',
    group: 'wallet',
    source: 'Path of Fire maps',
    check: currencyAmount(300, TRINKET_CURRENCY.elegyMosaic, [
      [COALESCENCE_ITEM.giftOfTheRider, 300],
      ...scaled(DESERT_MASTERY, 300)
    ])
  },
  {
    id: 'magnetite-shard',
    label: 'Magnetite Shard',
    group: 'wallet',
    source: 'Raids',
    check: currencyAmount(100, TRINKET_CURRENCY.magnetiteShard, [
      [COALESCENCE_ITEM.alembicApparatus, 100],
      [COALESCENCE_ITEM.giftOfComplexEmotions, 100],
      [COALESCENCE_ITEM.giftOfCompassion, 100]
    ])
  }
]

export const COALESCENCE: LegendaryTrinket = {
  kind: 'trinket',
  id: 'coalescence',
  title: 'Coalescence',
  description: 'Raid ring from three Coalescence collections, forged in the Mystic Forge.',
  summary:
    'Path of Fire raid legendary ring. Mystic Forge: Hateful Sworl + Gift of Patience + Mystic Tribute + Gift of Compassion.',
  expansion: 'Raids',
  itemId: TRINKET_ITEM.coalescence,
  trinketType: 'ring',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'sworl', label: 'Hateful Sworl', itemIds: [COALESCENCE_ITEM.hatefulSworl] },
    { id: 'patience', label: 'Gift of Patience', itemIds: [COALESCENCE_ITEM.giftOfPatience] },
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'compassion', label: 'Gift of Compassion', itemIds: [COALESCENCE_ITEM.giftOfCompassion] }
  ],
  phases: [
    {
      id: 'unbridled',
      title: 'Collection: Coalescence I: Unbridled',
      steps: [
        {
          id: 'coalescence.unbridled.unlock',
          label: 'Loot a raid boss chest to unlock the collection',
          check: MANUAL
        },
        {
          id: 'coalescence.unbridled.logbook',
          label: 'Forge the Meditation Logbook',
          detail:
            'Transcendental Binding, Ink and Parchment (1 Magnetite Shard each, Scholar Glenna) + 100 Pulsing Brandspark.',
          check: itemAmount(1, [[COALESCENCE_ITEM.meditationLogbook], [COALESCENCE_ITEM.hatefulSworl]]),
          wikiPath: 'Meditation_Logbook'
        },
        {
          id: 'coalescence.unbridled.collection',
          label: 'Coalescence I: Unbridled',
          detail: 'Visit a spot in each Path of Fire map with the Logbook → Hateful Sworl.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.coalescenceUnbridled] },
          wikiPath: 'Coalescence_I:_Unbridled',
          subSteps: COALESCENCE_I_UNBRIDLED_ITEMS,
          etaResource: 'collection-item'
        }
      ]
    },
    {
      id: 'the-gift',
      title: 'Collection: Coalescence II: The Gift',
      steps: [
        {
          id: 'coalescence.the-gift.alembic',
          label: 'Buy the Alembic Apparatus',
          detail: '100 Magnetite Shards + 10 gold from the Mythwright Gambit vendor.',
          check: itemAmount(1, [
            [COALESCENCE_ITEM.alembicApparatus],
            [COALESCENCE_ITEM.giftOfComplexEmotions],
            [COALESCENCE_ITEM.giftOfCompassion]
          ]),
          wikiPath: 'Alembic_Apparatus'
        },
        {
          id: 'coalescence.the-gift.collection',
          label: 'Coalescence II: The Gift',
          detail: 'Fill eight emotion bottles across Tyria → Gift of Complex Emotions.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.coalescenceTheGift] },
          wikiPath: 'Coalescence_II:_The_Gift',
          subSteps: COALESCENCE_II_THE_GIFT_ITEMS,
          etaResource: 'collection-item'
        }
      ]
    },
    {
      id: 'culmination',
      title: 'Collection: Coalescence III: Culmination',
      steps: [
        {
          id: 'coalescence.culmination.collection',
          label: 'Coalescence III: Culmination',
          detail: 'Twisted essences drop from the Key of Ahdashim bosses (weekly) → Gift of Patience.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.coalescenceCulmination] },
          wikiPath: 'Coalescence_III:_Culmination',
          subSteps: COALESCENCE_III_CULMINATION_ITEMS,
          etaResource: 'collection-item'
        }
      ]
    },
    {
      id: 'compassion',
      title: 'Gift of Compassion',
      steps: [
        {
          id: 'coalescence.compassion.desert',
          label: 'Gift of the Desert',
          detail:
            'Map-complete Crystal Oasis, Desert Highlands, Elon Riverlands and the Desolation, buy their gifts for Karma, then forge them.',
          check: itemAmount(1, [[COALESCENCE_ITEM.giftOfTheDesert], ...DESERT_MASTERY]),
          wikiPath: 'Gift_of_the_Desert'
        },
        ...mountSteps,
        {
          id: 'coalescence.compassion.rider',
          label: 'Gift of the Rider',
          detail: 'Four mount spirits at 75 Elegy Mosaic each, forged together.',
          check: itemAmount(1, [[COALESCENCE_ITEM.giftOfTheRider], ...DESERT_MASTERY]),
          wikiPath: 'Gift_of_the_Rider'
        },
        {
          id: 'coalescence.compassion.incense',
          label: '250 Funerary Incense',
          check: itemAmount(250, [[SHARED_ITEM.funeraryIncense], ...scaled(DESERT_MASTERY, 250)]),
          wikiPath: 'Funerary_Incense'
        },
        bloodstoneShardStep('coalescence', DESERT_MASTERY),
        {
          id: 'coalescence.compassion.desert-mastery',
          label: 'Forge the Gift of Desert Mastery',
          check: itemAmount(1, DESERT_MASTERY),
          wikiPath: 'Gift_of_Desert_Mastery'
        },
        {
          id: 'coalescence.compassion.dark-energy',
          label: '6 Balls of Dark Energy',
          detail: 'Salvage ascended weapons, armor or trinkets.',
          check: itemAmount(6, [[SHARED_ITEM.ballOfDarkEnergy], [COALESCENCE_ITEM.giftOfCompassion, 6]]),
          wikiPath: 'Ball_of_Dark_Energy'
        },
        {
          id: 'coalescence.compassion.insight',
          label: '150 Legendary Insight',
          check: currencyAmount(150, CURRENCY.legendaryInsight, [[COALESCENCE_ITEM.giftOfCompassion, 150]]),
          wikiPath: 'Legendary_Insight'
        },
        {
          id: 'coalescence.compassion.gift',
          label: 'Buy the Gift of Compassion from Scholar Glenna',
          detail: '150 Legendary Insight + Gift of Complex Emotions + Gift of Desert Mastery + 6 Balls of Dark Energy.',
          check: itemAmount(1, COMPASSION),
          wikiPath: 'Gift_of_Compassion'
        }
      ]
    },
    mysticTributePhase('coalescence'),
    { id: 'craft', title: 'Craft', steps: [forgeStep('coalescence', 'Forge Coalescence in the Mystic Forge', 'Coalescence')] }
  ],
  materials: MATERIALS
}
