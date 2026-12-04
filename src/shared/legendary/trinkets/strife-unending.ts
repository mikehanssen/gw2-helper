import { currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'
import {
  condensedT6Materials,
  forgeStep,
  giftOfTheMistsMaterials,
  giftOfTheMistsSteps,
  itemMaterial,
  scaled
} from '@shared/legendary/trinkets/shared-gifts.ts'
import type { Containers } from '@shared/legendary/trinkets/shared-gifts.ts'
import {
  MISTWALKER_INFUSION_IDS,
  SHARED_ITEM,
  STRIFE_UNENDING_ITEM as SU,
  TRINKET_ACHIEVEMENT,
  TRINKET_CURRENCY,
  TRINKET_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'
import {
  MISTS_RESEARCH_ITEMS,
  MISTS_RESEARCH_STRIFE_UNENDING_ITEMS
} from '@shared/legendary/trinkets/strife-unending-collections.ts'
import type { LegendaryTrinket, MaterialTarget } from '@shared/legendary/tracker-types.ts'

const WARRIOR: Containers = [[SU.giftOfTheMistWarrior]]
const MISTWALKER: Containers = [[SU.giftOfTheMistwalker]]
const WAR_PROSPERITY_COUNT = 3
/** Gift of the Mist Warrior holds three Gifts of War Prosperity. */
const PROSPERITY: Containers = [[SU.giftOfWarProsperity], ...scaled(WARRIOR, WAR_PROSPERITY_COUNT)]
/** Any stat variant of the infusion, or the gift it went into. */
const INFUSION: Containers = [...MISTWALKER_INFUSION_IDS.map((id) => [id] as const), ...MISTWALKER]

const MATERIALS: readonly MaterialTarget[] = [
  ...condensedT6Materials(WAR_PROSPERITY_COUNT, PROSPERITY),
  {
    id: 'mystic-clover',
    label: 'Mystic Clover',
    group: 'crafting',
    source: 'Mystic Forge',
    check: itemAmount(15 * WAR_PROSPERITY_COUNT, [[ITEM.mysticClover], ...scaled(PROSPERITY, 15)])
  },
  {
    id: 'gift-of-battle',
    label: 'Gift of Battle',
    group: 'crafting',
    source: 'WvW reward track',
    // Three in the Gifts of War Prosperity, two in the Gifts of the Mists.
    check: itemAmount(5, [
      [SHARED_ITEM.giftOfBattle],
      [SHARED_ITEM.giftOfTheMists],
      ...PROSPERITY,
      ...scaled(MISTWALKER, 2)
    ])
  },
  ...giftOfTheMistsMaterials(2, scaled(MISTWALKER, 2)),
  {
    id: 'wvw-skirmish-claim-ticket',
    label: 'WvW Skirmish Claim Ticket',
    group: 'wallet',
    source: 'WvW skirmish pips',
    check: currencyAmount(3000, TRINKET_CURRENCY.wvwSkirmishClaimTicket, scaled(INFUSION, 3000))
  },
  {
    id: 'badge-of-honor',
    label: 'Badge of Honor',
    group: 'wallet',
    source: 'WvW',
    check: currencyAmount(5000, TRINKET_CURRENCY.badgeOfHonor, scaled(INFUSION, 5000))
  },
  {
    id: 'testimony-of-castoran-heroics',
    label: 'Testimony of Castoran Heroics',
    group: 'wallet',
    source: 'WvW reward tracks',
    check: currencyAmount(500, TRINKET_CURRENCY.testimonyOfCastoranHeroics, scaled(WARRIOR, 500))
  },
  itemMaterial({
    id: 'grandmaster-mark-shard',
    label: 'Grandmaster Mark Shard',
    group: 'crafting',
    source: 'WvW reward tracks',
    itemId: SU.grandmasterMarkShard,
    amount: 50,
    containers: [SU.giftOfTheMistWarrior]
  }),
  itemMaterial({
    id: 'pile-of-recycled-siege-equipment',
    label: 'Pile of Recycled Siege Equipment',
    group: 'crafting',
    source: '250 siege blueprints each · Trading Post',
    itemId: SU.pileOfRecycledSiegeEquipment,
    amount: 25,
    containers: [SU.giftOfTheMistWarrior]
  })
]

export const STRIFE_UNENDING: LegendaryTrinket = {
  kind: 'trinket',
  id: 'strife-unending',
  title: 'Strife Unending',
  description: 'World vs. World accessory bought from Dugan for three gifts.',
  summary:
    'World vs. World legendary accessory, sold by Dugan for Gift of the Warclaw + Gift of the Mist Warrior + ' +
    'Gift of the Mistwalker. No Mystic Tribute.',
  expansion: 'World vs. World',
  itemId: TRINKET_ITEM.strifeUnending,
  trinketType: 'accessory',
  acquisition: { kind: 'vendor', label: 'Dugan · 3 gifts' },
  components: [],
  phases: [
    {
      id: 'research',
      title: 'Mists Research',
      steps: [
        {
          id: 'strife-unending.research.places',
          label: 'Mists Research',
          detail: 'Speak to Dugan and investigate seven places of power in WvW.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.mistsResearch] },
          wikiPath: 'Mists_Research',
          subSteps: MISTS_RESEARCH_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'strife-unending.research.infusion',
          label: 'Mistwalker Infusion',
          detail:
            '3,000 Skirmish Claim Tickets + 5,000 Badges of Honor + 20 Emblems of the Avenger + 2 Emblems of the ' +
            'Conqueror from Dugan. Any stat variant counts, equipped or not.',
          check: itemAmount(1, INFUSION),
          wikiPath: 'Mistwalker_Infusion'
        },
        {
          id: 'strife-unending.research.collection',
          label: 'Mists Research: Strife Unending',
          detail: 'With the infusion equipped: 100 kills, the Warclaw spirits and three keep captures → Gift of the Warclaw.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.mistsResearchStrifeUnending] },
          wikiPath: 'Mists_Research:_Strife_Unending',
          subSteps: MISTS_RESEARCH_STRIFE_UNENDING_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'strife-unending.research.warclaw',
          label: 'Gift of the Warclaw',
          check: itemAmount(1, [[SU.giftOfTheWarclaw]]),
          wikiPath: 'Gift_of_the_Warclaw'
        }
      ]
    },
    {
      id: 'mist-warrior',
      title: 'Gift of the Mist Warrior',
      steps: [
        {
          id: 'strife-unending.mist-warrior.prosperity',
          label: '3 Gifts of War Prosperity',
          detail: 'Each: Gift of Battle + 15 Mystic Clovers + Gift of Condensed Might + Gift of Condensed Magic.',
          check: itemAmount(WAR_PROSPERITY_COUNT, PROSPERITY),
          wikiPath: 'Gift_of_War_Prosperity'
        },
        {
          id: 'strife-unending.mist-warrior.siege',
          label: '25 Piles of Recycled Siege Equipment',
          detail: '250 blueprints of one siege type each.',
          check: itemAmount(25, [[SU.pileOfRecycledSiegeEquipment], ...scaled(WARRIOR, 25)]),
          wikiPath: 'Pile_of_Recycled_Siege_Equipment'
        },
        {
          id: 'strife-unending.mist-warrior.marks',
          label: '50 Grandmaster Mark Shards',
          check: itemAmount(50, [[SU.grandmasterMarkShard], ...scaled(WARRIOR, 50)]),
          wikiPath: 'Grandmaster_Mark_Shard'
        },
        {
          id: 'strife-unending.mist-warrior.gift',
          label: 'Buy the Gift of the Mist Warrior from Dugan',
          detail: '500 Testimonies of Castoran Heroics + the items above.',
          check: itemAmount(1, WARRIOR),
          wikiPath: 'Gift_of_the_Mist_Warrior'
        }
      ]
    },
    {
      id: 'mistwalker',
      title: 'Gift of the Mistwalker',
      steps: [
        ...giftOfTheMistsSteps('strife-unending', 2, scaled(MISTWALKER, 2)),
        {
          id: 'strife-unending.mistwalker.avenger',
          label: '40 Emblems of the Avenger',
          detail: 'One per 100 player kills (repeatable achievement), or 5 per Emblem of the Conqueror.',
          check: itemAmount(40, [[SHARED_ITEM.emblemOfTheAvenger], ...scaled(MISTWALKER, 40)]),
          wikiPath: 'Emblem_of_the_Avenger'
        },
        {
          id: 'strife-unending.mistwalker.conqueror',
          label: '2 Emblems of the Conqueror',
          detail: 'One per 100 objective captures or defenses (repeatable achievement).',
          check: itemAmount(2, [[SHARED_ITEM.emblemOfTheConqueror], ...scaled(MISTWALKER, 2)]),
          wikiPath: 'Emblem_of_the_Conqueror'
        },
        {
          id: 'strife-unending.mistwalker.gift',
          label: 'Buy the Gift of the Mistwalker from Dugan',
          detail: '2 Gifts of the Mists + Mistwalker Infusion + 40 Emblems of the Avenger + 2 Emblems of the Conqueror.',
          check: itemAmount(1, MISTWALKER),
          wikiPath: 'Gift_of_the_Mistwalker'
        }
      ]
    },
    {
      id: 'craft',
      title: 'Buy',
      steps: [forgeStep('strife-unending', 'Buy Strife Unending from Dugan', 'Strife_Unending')]
    }
  ],
  materials: MATERIALS
}
