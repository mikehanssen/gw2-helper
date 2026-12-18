import { MANUAL, currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import {
  SIEGE_TURTLE_ACHIEVEMENT as ACH,
  SIEGE_TURTLE_ITEM as ITEM,
  STOMPING_AROUND_BIT as BIT
} from '@shared/legendary/mounts/mount-ids.ts'
import {
  GETTING_STRONGER_ITEMS,
  STARTING_SMALL_ITEMS,
  SUITING_UP_ITEMS
} from '@shared/legendary/mounts/siege-turtle-collections.ts'
import { TRINKET_CURRENCY } from '@shared/legendary/trinkets/trinket-ids.ts'
import type { MaterialTarget, MountGoal, Step } from '@shared/legendary/tracker-types.ts'

function chainStep(id: string, label: string, bit: number, detail?: string): Step {
  return {
    id: `siege-turtle.${id}`,
    label,
    detail,
    check: { kind: 'achievement-bit', id: ACH.stompingAround, bit }
  }
}

interface FidgetMaterialSpec {
  id: string
  label: string
  itemId: number
  /** Collection item Fidget makes from `amount` of the material. */
  collectionItemId: number
  amount: number
  achievementId: number
  bit: number
}

/** Raw ingredient traded to Fidget; the finished collection item still in the inventory counts as the full amount. */
function fidgetMaterial(spec: Readonly<FidgetMaterialSpec>): MaterialTarget {
  return {
    id: spec.id,
    label: spec.label,
    group: 'crafting',
    source: 'Trading Post',
    check: itemAmount(spec.amount, [[spec.itemId], [spec.collectionItemId, spec.amount]]),
    consumedBy: { achievementId: spec.achievementId, bits: [spec.bit] }
  }
}

const MATERIALS: readonly MaterialTarget[] = [
  fidgetMaterial({
    id: 'kale-leaf',
    label: 'Kale Leaf',
    itemId: ITEM.kaleLeaf,
    collectionItemId: ITEM.boxOfChoppedKale,
    amount: 250,
    achievementId: ACH.startingSmall,
    bit: 1
  }),
  fidgetMaterial({
    id: 'carrot',
    label: 'Carrot',
    itemId: ITEM.carrot,
    collectionItemId: ITEM.packOfChoppedCarrots,
    amount: 150,
    achievementId: ACH.startingSmall,
    bit: 2
  }),
  fidgetMaterial({
    id: 'head-of-lettuce',
    label: 'Head of Lettuce',
    itemId: ITEM.headOfLettuce,
    collectionItemId: ITEM.pileOfChoppedLettuce,
    amount: 250,
    achievementId: ACH.startingSmall,
    bit: 3
  }),
  fidgetMaterial({
    id: 'strawberry',
    label: 'Strawberry',
    itemId: ITEM.strawberry,
    collectionItemId: ITEM.bowlOfChoppedStrawberries,
    amount: 250,
    achievementId: ACH.startingSmall,
    bit: 4
  }),
  fidgetMaterial({
    id: 'fine-fish-fillet',
    label: 'Fine Fish Fillet',
    itemId: ITEM.fineFishFillet,
    collectionItemId: ITEM.bowlOfChoppedFineFish,
    amount: 100,
    achievementId: ACH.gettingStronger,
    bit: 1
  }),
  fidgetMaterial({
    id: 'fabulous-fish-fillet',
    label: 'Fabulous Fish Fillet',
    itemId: ITEM.fabulousFishFillet,
    collectionItemId: ITEM.bowlOfChoppedFabulousFish,
    amount: 50,
    achievementId: ACH.gettingStronger,
    bit: 2
  }),
  fidgetMaterial({
    id: 'flavorful-fish-fillet',
    label: 'Flavorful Fish Fillet',
    itemId: ITEM.flavorfulFishFillet,
    collectionItemId: ITEM.bowlOfChoppedFlavorfulFish,
    amount: 10,
    achievementId: ACH.gettingStronger,
    bit: 3
  }),
  fidgetMaterial({
    id: 'fantastic-fish-fillet',
    label: 'Fantastic Fish Fillet',
    itemId: ITEM.fantasticFishFillet,
    collectionItemId: ITEM.bowlOfChoppedFantasticFish,
    amount: 5,
    achievementId: ACH.gettingStronger,
    bit: 4
  }),
  fidgetMaterial({
    id: 'unidentified-dye',
    label: 'Unidentified Dye',
    itemId: ITEM.unidentifiedDye,
    collectionItemId: ITEM.saddleColorSelection,
    amount: 25,
    achievementId: ACH.suitingUp,
    bit: 8
  }),
  {
    id: 'karma',
    label: 'Karma',
    group: 'wallet',
    source: 'Wallet',
    // 7,000 each for the Turret Plans and the Thruster Plans.
    check: currencyAmount(14_000, TRINKET_CURRENCY.karma, [
      [ITEM.turretPlans, 7_000],
      [ITEM.thrusterPlans, 7_000]
    ]),
    consumedBy: { achievementId: ACH.suitingUp, bits: [2, 6] }
  }
]

export const SIEGE_TURTLE: MountGoal = {
  kind: 'mount',
  id: 'siege-turtle',
  title: 'Siege Turtle',
  description: 'Two-seat combat mount from End of Dragons, raised from an egg with Rota in Arborstone.',
  summary:
    'Stomping Around: get a Turtle Egg in Dragon’s End, then feed and equip the turtle through three collections ' +
    'traded in with Fidget and gathered across Cantha.',
  expansion: 'End of Dragons',
  unlockAchievementId: ACH.stompingAround,
  phases: [
    {
      id: 'egg',
      title: 'Turtle Egg',
      steps: [
        {
          id: 'siege-turtle.egg.access',
          label: 'Own End of Dragons',
          detail: 'The Siege Turtle can only be unlocked with the End of Dragons expansion.',
          check: MANUAL,
          wikiPath: 'Guild_Wars_2:_End_of_Dragons'
        },
        chainStep(
          'egg.turtle-egg',
          'Get a Turtle Egg',
          BIT.turtleEgg,
          'Drops from a successful Battle for the Jade Sea meta in Dragon’s End, or buy it from the Peddler there ' +
            'for 200 Writs of Dragon’s End.'
        ),
        chainStep('egg.meet-rota', 'Bring the egg to Rota in Arborstone', BIT.meetRota)
      ]
    },
    {
      id: 'starting-small',
      title: 'Starting Small',
      steps: [
        {
          id: 'siege-turtle.starting-small.collection',
          label: 'Turtle Unlock: Starting Small',
          detail: 'Raw ingredients only, no cooking: 250 Kale, 150 Carrots, 250 Lettuce, 250 Strawberries.',
          check: { kind: 'achievement', ids: [ACH.startingSmall] },
          wikiPath: 'Turtle_Unlock:_Starting_Small',
          subSteps: STARTING_SMALL_ITEMS
        },
        chainStep('starting-small.rota', 'Discuss additional feeding options with Rota', BIT.feedingOptions)
      ]
    },
    {
      id: 'getting-stronger',
      title: 'Getting Stronger',
      steps: [
        {
          id: 'siege-turtle.getting-stronger.collection',
          label: 'Turtle Unlock: Getting Stronger',
          detail: 'Needs Fishing unlocked. Every fillet is also on the Trading Post.',
          check: { kind: 'achievement', ids: [ACH.gettingStronger] },
          wikiPath: 'Turtle_Unlock:_Getting_Stronger',
          subSteps: GETTING_STRONGER_ITEMS
        },
        chainStep('getting-stronger.rota', 'Discuss saddle construction with Rota', BIT.saddleConstruction)
      ]
    },
    {
      id: 'suiting-up',
      title: 'Suiting Up',
      steps: [
        {
          id: 'siege-turtle.suiting-up.collection',
          label: 'Turtle Unlock: Suiting Up',
          detail: 'Events, heart vendors and a raid across Cantha; the two plans cost 32 gold and 14,000 Karma in total.',
          check: { kind: 'achievement', ids: [ACH.suitingUp] },
          wikiPath: 'Turtle_Unlock:_Suiting_Up',
          subSteps: SUITING_UP_ITEMS,
          etaResource: 'collection-item'
        },
        {
          id: 'siege-turtle.suiting-up.unlock',
          label: 'Talk to Rota to receive your turtle',
          detail: 'Completes Stomping Around and unlocks the Siege Turtle mastery line.',
          check: { kind: 'achievement', ids: [ACH.stompingAround] },
          wikiPath: 'Stomping_Around'
        }
      ]
    }
  ],
  materials: MATERIALS
}
