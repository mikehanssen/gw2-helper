import { currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import type { SourceTuple } from '@shared/legendary/check-builders.ts'
import { CURRENCY, ITEM } from '@shared/legendary/gw2-ids.ts'
import { SHARED_ITEM, TRIBUTE_ITEM, TRINKET_RECIPE } from '@shared/legendary/trinkets/trinket-ids.ts'
import type { MaterialTarget, Phase, Step, TrinketId } from '@shared/legendary/tracker-types.ts'

/** Crafted items that already consumed an input, as `[itemId, inputs per item]`, so owning them counts toward it. */
export type Containers = readonly SourceTuple[]

/** Scales container credits from "per item" to "per `units` of the tracked quantity". */
export function scaled(containers: Containers, units: number): SourceTuple[] {
  return containers.map(([id, count = 1]) => [id, count * units] as const)
}

const MYSTIC_TRIBUTE_CONTAINERS: Containers = [[TRIBUTE_ITEM.mysticTribute]]

/** Mystic Tribute: 2 Gift of Condensed Might + 2 Gift of Condensed Magic + 77 Mystic Clover + 250 Mystic Coin. */
export function mysticTributePhase(goalId: TrinketId): Phase {
  const id = (key: string) => `${goalId}.tribute.${key}`
  return {
    id: 'tribute',
    title: 'Mystic Tribute',
    steps: [
      {
        id: id('condensed-might'),
        label: 'Gift of Condensed Might ×2',
        detail: 'Gifts of Fangs, Scales, Claws and Bones in the Mystic Forge (crafted at 400 from recipe sheets).',
        check: itemAmount(2, [[ITEM.giftOfCondensedMight], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 2)]),
        wikiPath: 'Gift_of_Condensed_Might'
      },
      {
        id: id('condensed-magic'),
        label: 'Gift of Condensed Magic ×2',
        detail: 'Gifts of Blood, Venom, Totems and Dust in the Mystic Forge.',
        check: itemAmount(2, [[ITEM.giftOfCondensedMagic], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 2)]),
        wikiPath: 'Gift_of_Condensed_Magic'
      },
      {
        id: id('clovers'),
        label: '77 Mystic Clovers',
        check: itemAmount(77, [[ITEM.mysticClover], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 77)]),
        wikiPath: 'Mystic_Clover'
      },
      {
        id: id('coins'),
        label: '250 Mystic Coins',
        check: itemAmount(250, [[ITEM.mysticCoin], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 250)]),
        wikiPath: 'Mystic_Coin'
      },
      {
        id: id('mystic-tribute'),
        label: 'Forge the Mystic Tribute',
        check: itemAmount(1, [[TRIBUTE_ITEM.mysticTribute]]),
        wikiPath: 'Mystic_Tribute'
      }
    ]
  }
}

const T6_FAMILIES = [
  { id: 'vicious-fang', label: 'Vicious Fang', raw: ITEM.viciousFang, gift: TRIBUTE_ITEM.giftOfFangs, condensed: 'might' },
  { id: 'armored-scale', label: 'Armored Scale', raw: ITEM.armoredScale, gift: TRIBUTE_ITEM.giftOfScales, condensed: 'might' },
  { id: 'vicious-claw', label: 'Vicious Claw', raw: ITEM.viciousClaw, gift: TRIBUTE_ITEM.giftOfClaws, condensed: 'might' },
  { id: 'ancient-bone', label: 'Ancient Bone', raw: ITEM.ancientBone, gift: TRIBUTE_ITEM.giftOfBones, condensed: 'might' },
  {
    id: 'vial-of-powerful-blood',
    label: 'Vial of Powerful Blood',
    raw: ITEM.vialOfPowerfulBlood,
    gift: TRIBUTE_ITEM.giftOfBlood,
    condensed: 'magic'
  },
  {
    id: 'powerful-venom-sac',
    label: 'Powerful Venom Sac',
    raw: ITEM.powerfulVenomSac,
    gift: TRIBUTE_ITEM.giftOfVenom,
    condensed: 'magic'
  },
  { id: 'elaborate-totem', label: 'Elaborate Totem', raw: ITEM.elaborateTotem, gift: TRIBUTE_ITEM.giftOfTotems, condensed: 'magic' },
  {
    id: 'pile-of-crystalline-dust',
    label: 'Pile of Crystalline Dust',
    raw: ITEM.pileOfCrystallineDust,
    gift: TRIBUTE_ITEM.giftOfDust,
    condensed: 'magic'
  }
] as const

/** Units of a T6 material inside one family gift or one condensed gift. */
const T6_PER_GIFT = 100

/**
 * T6 materials for `condensedEach` Gifts of Condensed Might and Magic. `containers` are items that
 * consumed condensed gifts, counted in condensed gifts per item.
 */
export function condensedT6Materials(condensedEach: number, containers: Containers): MaterialTarget[] {
  return T6_FAMILIES.map((family) => ({
    id: family.id,
    label: family.label,
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(condensedEach * T6_PER_GIFT, [
      [family.raw],
      [family.gift, T6_PER_GIFT],
      [family.condensed === 'might' ? ITEM.giftOfCondensedMight : ITEM.giftOfCondensedMagic, T6_PER_GIFT],
      ...scaled(containers, T6_PER_GIFT)
    ])
  }))
}

/** Clovers, coins and T6 materials for one Mystic Tribute. */
export function mysticTributeMaterials(): MaterialTarget[] {
  return [
    {
      id: 'mystic-clover',
      label: 'Mystic Clover',
      group: 'crafting',
      source: 'Mystic Forge',
      check: itemAmount(77, [[ITEM.mysticClover], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 77)])
    },
    {
      id: 'mystic-coin',
      label: 'Mystic Coin',
      group: 'crafting',
      source: 'Trading Post',
      check: itemAmount(250, [[ITEM.mysticCoin], ...scaled(MYSTIC_TRIBUTE_CONTAINERS, 250)])
    },
    ...condensedT6Materials(2, scaled(MYSTIC_TRIBUTE_CONTAINERS, 2))
  ]
}

/**
 * Steps for `count` Gifts of the Mists (Gift of Battle + Glory + War + Cube of Stabilized Dark Energy).
 * `containers` consumed Gifts of the Mists, counted in gifts per item.
 */
export function giftOfTheMistsSteps(goalId: TrinketId, count: number, containers: Containers): Step[] {
  const id = (key: string) => `${goalId}.mists.${key}`
  const held: Containers = [[SHARED_ITEM.giftOfTheMists], ...containers]
  const times = count > 1 ? ` ×${count}` : ''
  return [
    {
      id: id('gift-of-battle'),
      label: `Gift of Battle${times}`,
      detail: 'Final tier of the Gift of Battle reward track in WvW.',
      check: itemAmount(count, [[SHARED_ITEM.giftOfBattle], ...held]),
      wikiPath: 'Gift_of_Battle'
    },
    {
      id: id('gift-of-glory'),
      label: `Gift of Glory${times}`,
      detail: '250 Shards of Glory each, from Miyani or a Mystic Forge Attendant.',
      check: itemAmount(count, [[SHARED_ITEM.giftOfGlory], ...held]),
      wikiPath: 'Gift_of_Glory'
    },
    {
      id: id('gift-of-war'),
      label: `Gift of War${times}`,
      detail: '250 Memories of Battle each, from the same vendors.',
      check: itemAmount(count, [[SHARED_ITEM.giftOfWar], ...held]),
      wikiPath: 'Gift_of_War'
    },
    {
      id: id('cube'),
      label: `Cube of Stabilized Dark Energy${times}`,
      detail: 'Crafted at 500: Ball of Dark Energy (salvaged from ascended gear) + 75 Stabilizing Matrix.',
      check: itemAmount(count, [[SHARED_ITEM.cubeOfStabilizedDarkEnergy], ...held]),
      wikiPath: 'Cube_of_Stabilized_Dark_Energy'
    },
    {
      id: id('gift-of-the-mists'),
      label: `Forge the Gift of the Mists${times}`,
      check: itemAmount(count, held),
      wikiPath: 'Gift_of_the_Mists'
    }
  ]
}

/** Shards of Glory and Memories of Battle for `count` Gifts of the Mists, plus any extra the trinket needs. */
export function giftOfTheMistsMaterials(
  count: number,
  containers: Containers,
  extra: Readonly<{ shardOfGlory?: number; memoryOfBattle?: number }> = {}
): MaterialTarget[] {
  const held: Containers = [[SHARED_ITEM.giftOfTheMists], ...containers]
  return [
    {
      id: 'shard-of-glory',
      label: 'Shard of Glory',
      group: 'crafting',
      source: 'PvP reward tracks',
      check: itemAmount(250 * count + (extra.shardOfGlory ?? 0), [
        [SHARED_ITEM.shardOfGlory],
        [SHARED_ITEM.giftOfGlory, 250],
        ...scaled(held, 250)
      ])
    },
    {
      id: 'memory-of-battle',
      label: 'Memory of Battle',
      group: 'crafting',
      source: 'WvW · Trading Post',
      check: itemAmount(250 * count + (extra.memoryOfBattle ?? 0), [
        [SHARED_ITEM.memoryOfBattle],
        [SHARED_ITEM.giftOfWar, 250],
        ...scaled(held, 250)
      ])
    }
  ]
}

/** Gift of Energy (Artificer 400 from a 10 gold recipe sheet): 250 of each of the four dusts. */
export function giftOfEnergySteps(goalId: TrinketId, containers: Containers): Step[] {
  return [
    {
      id: `${goalId}.energy.recipe`,
      label: 'Learn Recipe: Gift of Energy',
      detail: '10 gold from Miyani or a Mystic Forge Attendant; Artificer 400.',
      check: { kind: 'recipe', ids: [TRINKET_RECIPE.giftOfEnergy] },
      wikiPath: 'Recipe:_Gift_of_Energy'
    },
    {
      id: `${goalId}.energy.gift`,
      label: 'Craft the Gift of Energy',
      detail: '250 each of Crystalline, Incandescent, Luminous and Radiant Dust.',
      check: itemAmount(1, [[SHARED_ITEM.giftOfEnergy], ...containers]),
      wikiPath: 'Gift_of_Energy'
    }
  ]
}

export function icyRunestonesStep(goalId: TrinketId, containers: Containers): Step {
  return {
    id: `${goalId}.icy-runestones`,
    label: '100 Icy Runestones',
    detail: '1 gold each from Rojan the Penitent, or swap Mystic Runestones 1:1.',
    check: itemAmount(100, [[SHARED_ITEM.icyRunestone], ...scaled(containers, 100)]),
    wikiPath: 'Icy_Runestone'
  }
}

export function icyRunestoneMaterial(containers: Containers): MaterialTarget {
  return {
    id: 'icy-runestone',
    label: 'Icy Runestone',
    group: 'crafting',
    source: 'Rojan the Penitent · 1 gold',
    check: itemAmount(100, [[SHARED_ITEM.icyRunestone], ...scaled(containers, 100)])
  }
}

export function bloodstoneShardStep(goalId: TrinketId, containers: Containers): Step {
  return {
    id: `${goalId}.bloodstone-shard`,
    label: 'Bloodstone Shard',
    detail: '200 Spirit Shards from Miyani or a Mystic Forge Attendant.',
    check: itemAmount(1, [[SHARED_ITEM.bloodstoneShard], ...containers]),
    wikiPath: 'Bloodstone_Shard'
  }
}

/** Spirit Shards for `bloodstoneShards` Bloodstone Shards (200 each) plus `extra` spent elsewhere. */
export function spiritShardMaterial(bloodstoneShards: number, containers: Containers, extra = 0): MaterialTarget {
  return {
    id: 'spirit-shard',
    label: 'Spirit Shard',
    group: 'wallet',
    source: 'Wallet',
    check: currencyAmount(200 * bloodstoneShards + extra, CURRENCY.spiritShard, [
      [SHARED_ITEM.bloodstoneShard, 200],
      ...scaled(containers, 200)
    ])
  }
}

export interface ItemMaterialSpec {
  id: string
  label: string
  group: MaterialTarget['group']
  source: string
  itemId: number
  amount: number
  /** Items that consumed this material; each holds the full `amount`. */
  containers: readonly number[]
}

/** A material needed `amount` times in one recipe, counted again by any crafted item that holds it. */
export function itemMaterial(spec: Readonly<ItemMaterialSpec>): MaterialTarget {
  return {
    id: spec.id,
    label: spec.label,
    group: spec.group,
    source: spec.source,
    check: itemAmount(spec.amount, [[spec.itemId], ...spec.containers.map((id) => [id, spec.amount] as const)])
  }
}

/** The usual last phase: forge `name` in the Mystic Forge; its wiki page is the name with underscores. */
export function craftPhase(goalId: TrinketId, name: string): Phase {
  return {
    id: 'craft',
    title: 'Craft',
    steps: [forgeStep(goalId, `Forge ${name} in the Mystic Forge`, name.replace(/ /g, '_'))]
  }
}

/** Shared final step: the trinket in the Legendary Armory. */
export function forgeStep(goalId: TrinketId, label: string, wikiPath: string): Step {
  return { id: `${goalId}.craft.forge`, label, check: { kind: 'legendary' }, wikiPath }
}
