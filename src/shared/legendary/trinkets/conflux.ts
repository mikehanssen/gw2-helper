import { currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { CURRENCY } from '@shared/legendary/gw2-ids.ts'
import {
  forgeStep,
  giftOfTheMistsSteps,
  icyRunestoneMaterial,
  icyRunestonesStep,
  mysticTributeMaterials,
  mysticTributePhase
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  CONFLUX_ITEM,
  SHARED_ITEM,
  TRIBUTE_ITEM,
  TRINKET_CURRENCY,
  TRINKET_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import type { LegendaryTrinket, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const WORLD: Containers = [[CONFLUX_ITEM.giftOfTheWorld]]
const COMMENDATION: Containers = [[CONFLUX_ITEM.warCommendation], ...WORLD]
const WARFARE: Containers = [[CONFLUX_ITEM.giftOfWarfare], ...COMMENDATION]
const CONQUERING: Containers = [[CONFLUX_ITEM.giftOfConquering]]

const MATERIALS: readonly MaterialTarget[] = [
  ...mysticTributeMaterials(),
  icyRunestoneMaterial(WORLD),
  {
    id: 'wvw-skirmish-claim-ticket',
    label: 'WvW Skirmish Claim Ticket',
    group: 'wallet',
    source: 'WvW skirmish pips',
    // Essence of Annihilation 350, Mist Pearl 750, Mist-Enhanced Mithril 750.
    check: currencyAmount(1850, TRINKET_CURRENCY.wvwSkirmishClaimTicket, [
      [CONFLUX_ITEM.giftOfWarfare, 350],
      [CONFLUX_ITEM.mistPearl, 750],
      [CONFLUX_ITEM.mistEnhancedMithril, 750],
      [CONFLUX_ITEM.warCommendation, 1850],
      [CONFLUX_ITEM.giftOfTheWorld, 1850]
    ])
  },
  {
    id: 'memory-of-battle',
    label: 'Memory of Battle',
    group: 'crafting',
    source: 'WvW · Trading Post',
    // Carnage 500, Pearl 250, Mithril 250, Gift of War 250, Dedication 250, Conquering 250.
    check: itemAmount(1750, [
      [SHARED_ITEM.memoryOfBattle],
      [SHARED_ITEM.giftOfWar, 250],
      [SHARED_ITEM.giftOfTheMists, 250],
      [CONFLUX_ITEM.giftOfWarfare, 500],
      [CONFLUX_ITEM.mistPearl, 250],
      [CONFLUX_ITEM.mistEnhancedMithril, 250],
      [CONFLUX_ITEM.warCommendation, 1000],
      [CONFLUX_ITEM.giftOfWarDedication, 250],
      [CONFLUX_ITEM.giftOfTheWorld, 1500],
      [CONFLUX_ITEM.giftOfConquering, 250]
    ])
  },
  {
    id: 'badge-of-honor',
    label: 'Badge of Honor',
    group: 'wallet',
    source: 'WvW',
    // Essence of Strategy 1,000 + Certificate of Honor 500.
    check: currencyAmount(1500, TRINKET_CURRENCY.badgeOfHonor, [
      [CONFLUX_ITEM.giftOfWarfare, 1000],
      [CONFLUX_ITEM.warCommendation, 1000],
      [CONFLUX_ITEM.giftOfWarDedication, 500],
      [CONFLUX_ITEM.giftOfTheWorld, 1500]
    ])
  },
  {
    id: 'testimony-of-castoran-heroics',
    label: 'Testimony of Castoran Heroics',
    group: 'wallet',
    source: 'WvW reward tracks',
    // Essence of Animosity 500 + Certificate of Heroics 250.
    check: currencyAmount(750, TRINKET_CURRENCY.testimonyOfCastoranHeroics, [
      [CONFLUX_ITEM.giftOfWarfare, 500],
      [CONFLUX_ITEM.warCommendation, 500],
      [CONFLUX_ITEM.giftOfWarDedication, 250],
      [CONFLUX_ITEM.giftOfTheWorld, 750]
    ])
  },
  {
    id: 'shard-of-glory',
    label: 'Shard of Glory',
    group: 'crafting',
    source: 'PvP reward tracks',
    check: itemAmount(250, [
      [SHARED_ITEM.shardOfGlory],
      [SHARED_ITEM.giftOfGlory, 250],
      [SHARED_ITEM.giftOfTheMists, 250],
      [CONFLUX_ITEM.giftOfTheWorld, 250]
    ])
  },
  {
    id: 'gift-of-battle',
    label: 'Gift of Battle',
    group: 'crafting',
    source: 'WvW reward track',
    check: itemAmount(5, [
      [SHARED_ITEM.giftOfBattle],
      [SHARED_ITEM.giftOfTheMists],
      [CONFLUX_ITEM.giftOfTheWorld],
      [CONFLUX_ITEM.giftOfConquering, 4]
    ])
  },
  {
    id: 'spirit-shard',
    label: 'Spirit Shard',
    group: 'wallet',
    source: 'Wallet',
    // Glob of Condensed Spirit Energy 100 + two Augur's Stones at 20.
    check: currencyAmount(140, CURRENCY.spiritShard, [
      [SHARED_ITEM.globOfCondensedSpiritEnergy, 100],
      [CONFLUX_ITEM.giftOfWarDedication, 100],
      [CONFLUX_ITEM.giftOfTheWorld, 100],
      [SHARED_ITEM.visionCrystal, 20],
      [CONFLUX_ITEM.giftOfConquering, 40]
    ])
  }
]

export const CONFLUX: LegendaryTrinket = {
  kind: 'trinket',
  id: 'conflux',
  title: 'Conflux',
  description: 'World vs. World ring, paid for mostly with Skirmish Claim Tickets and Memories of Battle.',
  summary:
    'World vs. World legendary ring. Mystic Forge: Gift of the World + Mist Band (Infused) + Mystic Tribute + ' +
    'Gift of Conquering.',
  expansion: 'World vs. World',
  itemId: TRINKET_ITEM.conflux,
  trinketType: 'ring',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'world', label: 'Gift of the World', itemIds: [CONFLUX_ITEM.giftOfTheWorld] },
    { id: 'mist-band', label: 'Mist Band (Infused)', itemIds: [CONFLUX_ITEM.mistBand, CONFLUX_ITEM.attunedMistBand] },
    { id: 'tribute', label: 'Mystic Tribute', itemIds: [TRIBUTE_ITEM.mysticTribute] },
    { id: 'conquering', label: 'Gift of Conquering', itemIds: [CONFLUX_ITEM.giftOfConquering] }
  ],
  phases: [
    {
      id: 'commendation',
      title: 'War Commendation',
      steps: [
        {
          id: 'conflux.commendation.warfare',
          label: 'Gift of Warfare',
          detail:
            'Forge the four Mystic Essences (Strategy, Animosity, Carnage, Annihilation): each is an Essence bought with ' +
            'Badges, Testimonies, Memories or Tickets + 20/50 T6/T5 materials + 250 ascended materials.',
          check: itemAmount(1, WARFARE),
          wikiPath: 'Gift_of_Warfare'
        },
        {
          id: 'conflux.commendation.conqueror',
          label: 'Emblem of the Conqueror',
          detail: 'Capture or defend 100 objectives (repeatable achievement), or 100 Emblems of the Avenger.',
          check: itemAmount(1, [[SHARED_ITEM.emblemOfTheConqueror], ...COMMENDATION]),
          wikiPath: 'Emblem_of_the_Conqueror'
        },
        {
          id: 'conflux.commendation.mist-pearl',
          label: 'Mist Pearl',
          detail: '750 WvW Skirmish Claim Tickets + 250 Memories of Battle at the Legendary Commander War Razor.',
          check: itemAmount(1, [[CONFLUX_ITEM.mistPearl], ...COMMENDATION]),
          wikiPath: 'Mist_Pearl'
        },
        {
          id: 'conflux.commendation.mithril',
          label: 'Mist-Enhanced Mithril',
          detail: '750 WvW Skirmish Claim Tickets + 250 Memories of Battle at the same vendor.',
          check: itemAmount(1, [[CONFLUX_ITEM.mistEnhancedMithril], ...COMMENDATION]),
          wikiPath: 'Mist-Enhanced_Mithril'
        },
        {
          id: 'conflux.commendation.gift',
          label: 'Forge the War Commendation',
          check: itemAmount(1, COMMENDATION),
          wikiPath: 'War_Commendation'
        }
      ]
    },
    {
      id: 'world',
      title: 'Gift of the World',
      steps: [
        ...giftOfTheMistsSteps('conflux', 1, WORLD),
        {
          id: 'conflux.world.dedication',
          label: 'Gift of War Dedication',
          detail:
            'Certificate of Honor (500 Badges) + Certificate of Heroics (250 Testimonies) + Glob of Condensed Spirit ' +
            'Energy (100 Spirit Shards) + 250 Memories of Battle.',
          check: itemAmount(1, [[CONFLUX_ITEM.giftOfWarDedication], ...WORLD]),
          wikiPath: 'Gift_of_War_Dedication'
        },
        icyRunestonesStep('conflux', WORLD),
        {
          id: 'conflux.world.gift',
          label: 'Forge the Gift of the World',
          check: itemAmount(1, WORLD),
          wikiPath: 'Gift_of_the_World'
        }
      ]
    },
    {
      id: 'conquering',
      title: 'Gift of Conquering',
      steps: [
        {
          id: 'conflux.conquering.spike',
          label: 'Legendary Spike',
          detail: 'Random drop from players and NPCs in WvW.',
          check: itemAmount(1, [[CONFLUX_ITEM.legendarySpike], ...CONQUERING]),
          wikiPath: 'Legendary_Spike'
        },
        {
          id: 'conflux.conquering.gifts-of-battle',
          label: '4 more Gifts of Battle',
          detail: 'One Gift of Battle reward track run each.',
          check: itemAmount(4, [[SHARED_ITEM.giftOfBattle], [CONFLUX_ITEM.giftOfConquering, 4]]),
          wikiPath: 'Gift_of_Battle'
        },
        {
          id: 'conflux.conquering.vision-crystals',
          label: '2 Vision Crystals',
          detail: "Crafted at 500: 5 Bloodstone Bricks + 5 Dragonite Ingots + 5 Empyreal Stars + Augur's Stone.",
          check: itemAmount(2, [[SHARED_ITEM.visionCrystal], [CONFLUX_ITEM.giftOfConquering, 2]]),
          wikiPath: 'Vision_Crystal'
        },
        {
          id: 'conflux.conquering.gift',
          label: 'Forge the Gift of Conquering',
          detail: 'Legendary Spike + 4 Gifts of Battle + 250 Memories of Battle + 2 Vision Crystals.',
          check: itemAmount(1, CONQUERING),
          wikiPath: 'Gift_of_Conquering'
        }
      ]
    },
    {
      id: 'mist-band',
      title: 'Mist Band',
      steps: [
        {
          id: 'conflux.mist-band.ring',
          label: 'Mist Band (Infused)',
          detail:
            '100 Pristine Fractal Relics + 2 Integrated Fractal Matrices, 150 Ascended Shards of Glory + 170 Shards of ' +
            'Glory, or 350 Skirmish Claim Tickets + 250 Memories of Battle. The attuned version also counts.',
          check: itemAmount(1, [[CONFLUX_ITEM.mistBand], [CONFLUX_ITEM.attunedMistBand]]),
          wikiPath: 'Mist_Band_(Infused)'
        }
      ]
    },
    mysticTributePhase('conflux'),
    { id: 'craft', title: 'Craft', steps: [forgeStep('conflux', 'Forge Conflux in the Mystic Forge', 'Conflux')] }
  ],
  materials: MATERIALS
}
