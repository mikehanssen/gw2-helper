import { currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { CURRENCY } from '@shared/legendary/gw2-ids.ts'
import {
  forgeStep,
  giftOfTheMistsSteps,
  itemMaterial,
  mysticTributeMaterials,
  mysticTributePhase
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  SHARED_ITEM,
  TRANSCENDENCE_ITEM,
  TRIBUTE_ITEM,
  TRINKET_CURRENCY,
  TRINKET_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import type { LegendaryTrinket, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const CHAMPION: Containers = [[TRANSCENDENCE_ITEM.giftOfTheChampion]]
const SALT: Containers = [[TRANSCENDENCE_ITEM.saltForgedMistDiamond], ...CHAMPION]
const SKIRMISHING: Containers = [[TRANSCENDENCE_ITEM.giftOfSkirmishing]]

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  {
    id: 'shard-of-glory',
    label: 'Shard of Glory',
    group: 'crafting',
    source: 'PvP reward tracks',
    // Essences 250, Mist Diamond 250, Mist-Enhanced Orichalcum 250, Jar 1,000, Skirmishing 250, Gift of Glory 250.
    check: itemAmount(2250, [
      [SHARED_ITEM.shardOfGlory],
      [SHARED_ITEM.giftOfGlory, 250],
      [SHARED_ITEM.giftOfTheMists, 250],
      [TRANSCENDENCE_ITEM.vialOfSalt, 250],
      [TRANSCENDENCE_ITEM.mistDiamond, 250],
      [TRANSCENDENCE_ITEM.mistEnhancedOrichalcum, 250],
      [TRANSCENDENCE_ITEM.saltForgedMistDiamond, 750],
      [TRANSCENDENCE_ITEM.giftOfCompetitiveDedication, 1000],
      [TRANSCENDENCE_ITEM.giftOfTheChampion, 2000],
      [TRANSCENDENCE_ITEM.giftOfSkirmishing, 250]
    ])
  },
  {
    id: 'ascended-shard-of-glory',
    label: 'Ascended Shards of Glory',
    group: 'wallet',
    source: 'PvP league seasons',
    // Mist Diamond 250, Mist-Enhanced Orichalcum 250, Star of Glory 400.
    check: currencyAmount(900, TRINKET_CURRENCY.ascendedShardsOfGlory, [
      [TRANSCENDENCE_ITEM.mistDiamond, 250],
      [TRANSCENDENCE_ITEM.mistEnhancedOrichalcum, 250],
      [TRANSCENDENCE_ITEM.saltForgedMistDiamond, 500],
      [TRANSCENDENCE_ITEM.giftOfCompetitiveDedication, 400],
      [TRANSCENDENCE_ITEM.giftOfTheChampion, 900]
    ])
  },
  {
    id: 'pvp-league-ticket',
    label: 'PvP League Ticket',
    group: 'wallet',
    source: 'PvP league seasons',
    // Mist Diamond 25, Record of League Participation 20, 5 Certificates of Support 25.
    check: currencyAmount(70, TRINKET_CURRENCY.pvpLeagueTicket, [
      [TRANSCENDENCE_ITEM.mistDiamond, 25],
      [TRANSCENDENCE_ITEM.saltForgedMistDiamond, 25],
      [TRANSCENDENCE_ITEM.giftOfCompetitiveDedication, 20],
      [TRANSCENDENCE_ITEM.giftOfTheChampion, 45],
      [TRANSCENDENCE_ITEM.certificateOfSupport, 5],
      [TRANSCENDENCE_ITEM.giftOfSkirmishing, 25]
    ])
  },
  itemMaterial({
    id: 'memory-of-battle',
    label: 'Memory of Battle',
    group: 'crafting',
    source: 'WvW · Trading Post',
    itemId: SHARED_ITEM.memoryOfBattle,
    amount: 250,
    containers: [SHARED_ITEM.giftOfWar, SHARED_ITEM.giftOfTheMists, TRANSCENDENCE_ITEM.giftOfTheChampion]
  }),
  itemMaterial({
    id: 'orichalcum-ingot',
    label: 'Orichalcum Ingot',
    group: 'crafting',
    source: 'Trading Post',
    itemId: SHARED_ITEM.orichalcumIngot,
    amount: 250,
    containers: [
      TRANSCENDENCE_ITEM.mistEnhancedOrichalcum,
      TRANSCENDENCE_ITEM.saltForgedMistDiamond,
      TRANSCENDENCE_ITEM.giftOfTheChampion
    ]
  }),
  itemMaterial({
    id: 'tome-of-knowledge',
    label: 'Tome of Knowledge',
    group: 'crafting',
    source: "Reward tracks · Wizard's Vault",
    itemId: TRANSCENDENCE_ITEM.tomeOfKnowledge,
    amount: 100,
    containers: [TRANSCENDENCE_ITEM.tomeOfTheMists, TRANSCENDENCE_ITEM.giftOfTheChampion]
  }),
  itemMaterial({
    id: 'mist-core-fragment',
    label: 'Mist Core Fragment',
    group: 'crafting',
    source: 'Glorious reward track',
    itemId: TRANSCENDENCE_ITEM.mistCoreFragment,
    amount: 4,
    containers: [TRANSCENDENCE_ITEM.perfectMistCore, TRANSCENDENCE_ITEM.giftOfSkirmishing]
  }),
  {
    id: 'gift-of-battle',
    label: 'Gift of Battle',
    group: 'crafting',
    source: 'WvW reward track',
    check: itemAmount(1, [[SHARED_ITEM.giftOfBattle], [SHARED_ITEM.giftOfTheMists], ...CHAMPION])
  },
  {
    id: 'spirit-shard',
    label: 'Spirit Shard',
    group: 'wallet',
    source: 'Wallet',
    // Glob of Condensed Spirit Energy 100 + two Augur's Stones at 20.
    check: currencyAmount(140, CURRENCY.spiritShard, [
      [SHARED_ITEM.globOfCondensedSpiritEnergy, 100],
      [TRANSCENDENCE_ITEM.giftOfCompetitiveDedication, 100],
      [TRANSCENDENCE_ITEM.giftOfTheChampion, 100],
      [SHARED_ITEM.visionCrystal, 20],
      [TRANSCENDENCE_ITEM.giftOfSkirmishing, 40]
    ])
  }
]

export const TRANSCENDENCE: LegendaryTrinket = {
  kind: 'trinket',
  id: 'transcendence',
  title: 'Transcendence',
  description: 'Structured PvP amulet, paid for mostly with Shards of Glory and league currencies.',
  summary:
    'Structured PvP legendary amulet. Mystic Forge: Gift of the Champion + Mist Pendant + Mystic Tribute + ' +
    'Gift of Skirmishing.',
  expansion: 'Player vs. Player',
  itemId: TRINKET_ITEM.transcendence,
  trinketType: 'amulet',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'champion', label: 'Gift of the Champion', itemIds: [TRANSCENDENCE_ITEM.giftOfTheChampion] },
    { id: 'pendant', label: 'Mist Pendant', itemIds: [TRANSCENDENCE_ITEM.mistPendant] },
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'skirmishing', label: 'Gift of Skirmishing', itemIds: [TRANSCENDENCE_ITEM.giftOfSkirmishing] }
  ],
  phases: [
    {
      id: 'salt',
      title: 'Salt-Forged Mist Diamond',
      steps: [
        {
          id: 'transcendence.salt.vial',
          label: 'Vial of Salt',
          detail:
            'Forge the four Mystic Essences (Determination, Challenge, Discipline, Success): each is an Essence bought ' +
            'with Shards of Glory + 20/50 T6/T5 materials + 250 ascended materials.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.vialOfSalt], ...SALT]),
          wikiPath: 'Vial_of_Salt'
        },
        {
          id: 'transcendence.salt.victory',
          label: 'Emblem of Victory',
          detail: 'Win 120 ranked matches in one PvP season (repeatable achievement).',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.emblemOfVictory], ...SALT]),
          wikiPath: 'Emblem_of_Victory'
        },
        {
          id: 'transcendence.salt.diamond',
          label: 'Mist Diamond',
          detail: '25 League Tickets + 250 Ascended Shards of Glory + 250 Shards of Glory at the League Vendor.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.mistDiamond], ...SALT]),
          wikiPath: 'Mist_Diamond'
        },
        {
          id: 'transcendence.salt.orichalcum',
          label: 'Mist-Enhanced Orichalcum',
          detail: '250 Orichalcum Ingots + 250 Ascended Shards of Glory + 250 Shards of Glory.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.mistEnhancedOrichalcum], ...SALT]),
          wikiPath: 'Mist-Enhanced_Orichalcum'
        },
        {
          id: 'transcendence.salt.gift',
          label: 'Forge the Salt-Forged Mist Diamond',
          check: itemAmount(1, SALT),
          wikiPath: 'Salt-Forged_Mist_Diamond'
        }
      ]
    },
    {
      id: 'champion',
      title: 'Gift of the Champion',
      steps: [
        ...giftOfTheMistsSteps('transcendence', 1, CHAMPION),
        {
          id: 'transcendence.champion.dedication',
          label: 'Gift of Competitive Dedication',
          detail:
            'Record of League Participation (20 Tickets) + Star of Glory (400 Ascended Shards) + Glob of Condensed ' +
            'Spirit Energy (100 Spirit Shards) + Jar of Distilled Glory (1,000 Shards of Glory).',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.giftOfCompetitiveDedication], ...CHAMPION]),
          wikiPath: 'Gift_of_Competitive_Dedication'
        },
        {
          id: 'transcendence.champion.tome',
          label: 'Tome of the Mists',
          detail: '100 Tomes of Knowledge at the League Vendor.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.tomeOfTheMists], ...CHAMPION]),
          wikiPath: 'Tome_of_the_Mists'
        },
        {
          id: 'transcendence.champion.gift',
          label: 'Forge the Gift of the Champion',
          check: itemAmount(1, CHAMPION),
          wikiPath: 'Gift_of_the_Champion'
        }
      ]
    },
    {
      id: 'skirmishing',
      title: 'Gift of Skirmishing',
      steps: [
        {
          id: 'transcendence.skirmishing.core',
          label: 'Perfect Mist Core',
          detail: 'Combine 4 Mist Core Fragments from the Glorious reward track.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.perfectMistCore], ...SKIRMISHING]),
          wikiPath: 'Perfect_Mist_Core'
        },
        {
          id: 'transcendence.skirmishing.certificates',
          label: '5 Certificates of Support',
          detail: '5 League Tickets each at the League Vendor.',
          check: itemAmount(5, [[TRANSCENDENCE_ITEM.certificateOfSupport], [TRANSCENDENCE_ITEM.giftOfSkirmishing, 5]]),
          wikiPath: 'Certificate_of_Support'
        },
        {
          id: 'transcendence.skirmishing.vision-crystals',
          label: '2 Vision Crystals',
          detail: "Crafted at 500: 5 Bloodstone Bricks + 5 Dragonite Ingots + 5 Empyreal Stars + Augur's Stone.",
          check: itemAmount(2, [[SHARED_ITEM.visionCrystal], [TRANSCENDENCE_ITEM.giftOfSkirmishing, 2]]),
          wikiPath: 'Vision_Crystal'
        },
        {
          id: 'transcendence.skirmishing.gift',
          label: 'Forge the Gift of Skirmishing',
          detail: '2 Vision Crystals + 250 Shards of Glory + 5 Certificates of Support + Perfect Mist Core.',
          check: itemAmount(1, SKIRMISHING),
          wikiPath: 'Gift_of_Skirmishing'
        }
      ]
    },
    {
      id: 'pendant',
      title: 'Mist Pendant',
      steps: [
        {
          id: 'transcendence.pendant.amulet',
          label: 'Mist Pendant',
          detail:
            '125 Ascended Shards of Glory + 170 Shards of Glory, 100 Pristine Fractal Relics + 2 Integrated Fractal ' +
            'Matrices, or 260 Skirmish Claim Tickets + 250 Memories of Battle.',
          check: itemAmount(1, [[TRANSCENDENCE_ITEM.mistPendant]]),
          wikiPath: 'Mist_Pendant'
        }
      ]
    },
    mysticTributePhase('transcendence'),
    {
      id: 'craft',
      title: 'Craft',
      steps: [forgeStep('transcendence', 'Forge Transcendence in the Mystic Forge', 'Transcendence')]
    }
  ],
  materials: MATERIALS
}
