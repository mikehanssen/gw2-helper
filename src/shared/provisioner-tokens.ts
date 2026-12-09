import { z } from 'zod'
import { COPPER_PER_GOLD } from '@shared/legendary/tracker-types.ts'

/** Only tokens cheaper than this are worth showing on the dashboard. */
export const PROVISIONER_TOKEN_MAX_COPPER = COPPER_PER_GOLD
/** Each tab allows this many trades per week (since the June 2025 update). */
export const PROVISIONER_TRADES_PER_WEEK = 7

export interface ProvisionerTokenOption {
  itemId: number
  /** Items handed in for one token. */
  quantity: number
}

export interface ProvisionerTab {
  /** e.g. "Sylvari"; unique across every merchant. */
  name: string
  options: readonly ProvisionerTokenOption[]
}

export interface ProvisionerMerchant {
  /** NPC name; unique across merchants. */
  name: string
  location: string
  waypoint: string
  /** Waypoint ID, used for the in-game chat link. */
  waypointId: number
  tabs: readonly ProvisionerTab[]
}

function singles(itemIds: readonly number[]): ProvisionerTokenOption[] {
  return itemIds.map((itemId) => ({ itemId, quantity: 1 }))
}

/**
 * Weekly-limited tabs that take Trading Post items, from the wiki's Faction Provisioner page.
 * Account-bound and time-gated options are left out: they have no Trading Post price.
 */
export const PROVISIONER_MERCHANTS: readonly ProvisionerMerchant[] = [
  {
    name: 'Skritt Trader',
    location: "Lion's Arch",
    waypoint: "Commodore's Quarter Waypoint",
    waypointId: 1036,
    tabs: [
      {
        name: "Lion's Arch",
        options: [
          { itemId: 19721, quantity: 5 },
          { itemId: 24830, quantity: 1 }
        ]
      }
    ]
  },
  {
    name: 'Ash Legion Provisioner',
    location: 'Black Citadel',
    waypoint: 'Diessa Gate Waypoint',
    waypointId: 936,
    tabs: [
      {
        name: 'Black Citadel',
        options: [
          { itemId: 24366, quantity: 20 },
          { itemId: 24741, quantity: 12 }
        ]
      }
    ]
  },
  {
    name: 'Temple Quartermaster',
    location: "Divinity's Reach",
    waypoint: 'Ministers Waypoint',
    waypointId: 1278,
    tabs: [
      {
        name: "Divinity's Reach",
        options: [
          { itemId: 24678, quantity: 34 },
          { itemId: 24732, quantity: 4 }
        ]
      }
    ]
  },
  {
    name: 'Aym',
    location: 'Hoelbrak',
    waypoint: 'Trade Commons Waypoint',
    waypointId: 902,
    tabs: [
      {
        name: 'Hoelbrak',
        options: [
          { itemId: 24651, quantity: 20 },
          { itemId: 24729, quantity: 14 }
        ]
      }
    ]
  },
  {
    name: 'Synergetics Intern',
    location: 'Rata Sum',
    waypoint: 'Accountancy Waypoint',
    waypointId: 1206,
    tabs: [
      {
        name: 'Rata Sum',
        options: [
          { itemId: 24330, quantity: 24 },
          { itemId: 24726, quantity: 14 }
        ]
      }
    ]
  },
  {
    name: 'Warden Eve',
    location: 'The Grove',
    waypoint: "Reckoner's Waypoint",
    waypointId: 1211,
    tabs: [
      {
        name: 'The Grove',
        options: [
          { itemId: 66650, quantity: 3 },
          { itemId: 24735, quantity: 14 }
        ]
      }
    ]
  },
  {
    name: 'Quartermaster Natomi',
    location: 'Verdant Brink',
    waypoint: 'Shipwreck Peak Waypoint',
    waypointId: 2014,
    tabs: [
      { name: 'Sylvari', options: singles([46281, 46040, 46186, 45731, 45765, 45622]) },
      { name: 'Itzel', options: singles([15465, 13924, 14469, 11121, 11876, 10702]) },
      { name: 'Pact', options: singles([15394, 13895, 14517, 11295, 11798, 10722]) },
      { name: 'Noble', options: singles([15508, 13974, 14596, 11248, 11835, 10710]) },
      { name: 'Quaggan', options: singles([36779, 36813, 36750, 36892, 36891, 36746]) }
    ]
  },
  {
    name: 'Scavenger Rakatin',
    location: 'Auric Basin',
    waypoint: "Wanderer's Waypoint",
    waypointId: 2006,
    tabs: [
      { name: 'Priory', options: singles([38336, 38415, 38367, 38228, 38264, 38179]) },
      { name: 'Exalted', options: singles([15352, 13895, 14566, 11295, 11798, 10722]) },
      { name: 'Skritt', options: singles([15427, 13928, 14648, 11167, 11754, 10699]) }
    ]
  },
  {
    name: 'Supply Assistant',
    location: 'Tangled Depths',
    waypoint: 'Ogre Camp Waypoint',
    waypointId: 1996,
    tabs: [
      { name: 'Ogre', options: singles([15391, 13976, 14563, 11341, 11921, 10691]) },
      { name: 'Rata Novus', options: singles([15423, 13973, 14428, 11247, 11834, 10709]) },
      { name: 'Nuhoch', options: singles([15512, 13894, 14516, 11126, 11881, 10707]) },
      { name: 'SCAR Camp', options: singles([36779, 36780, 36812, 36844, 36842, 36806]) }
    ]
  }
]

export const PROVISIONER_TAB_NAMES: readonly string[] = PROVISIONER_MERCHANTS.flatMap((merchant) =>
  merchant.tabs.map((tab) => tab.name)
)

export const PROVISIONER_ITEM_IDS: readonly number[] = [
  ...new Set(PROVISIONER_MERCHANTS.flatMap((merchant) => merchant.tabs.flatMap((tab) => tab.options.map((option) => option.itemId))))
]

const provisionerTokenSchema = z.object({
  tab: z.string(),
  itemId: z.number().int(),
  itemName: z.string(),
  icon: z.string().nullable(),
  rarity: z.string().nullable(),
  quantity: z.number().int(),
  /** Instant-buy cost in copper of `quantity` items, i.e. one token. */
  cost: z.number()
})

const provisionerMerchantTokensSchema = z.object({
  merchant: z.string(),
  location: z.string(),
  waypoint: z.string(),
  waypointId: z.number().int(),
  /** Each tab's cheapest option, cheapest first; tabs with no listed option are absent. */
  tokens: z.array(provisionerTokenSchema)
})

export const provisionerTokensSchema = z.object({
  fetchedAt: z.string(),
  /** In data order; merchants without any priced tab are absent. */
  merchants: z.array(provisionerMerchantTokensSchema)
})

export type ProvisionerToken = z.infer<typeof provisionerTokenSchema>
export type ProvisionerMerchantTokens = z.infer<typeof provisionerMerchantTokensSchema>
export type ProvisionerTokens = z.infer<typeof provisionerTokensSchema>

export interface ProvisionerItem {
  name: string
  icon: string | null
  rarity: string | null
}

function cheapestToken(
  tab: Readonly<ProvisionerTab>,
  prices: ReadonlyMap<number, number>,
  items: ReadonlyMap<number, ProvisionerItem>
): ProvisionerToken | null {
  const priced = tab.options.flatMap((option) => {
    const unitPrice = prices.get(option.itemId)
    return unitPrice ? [{ ...option, cost: unitPrice * option.quantity }] : []
  })
  const cheapest = priced.reduce<(typeof priced)[number] | null>(
    (best, option) => (best === null || option.cost < best.cost ? option : best),
    null
  )
  if (!cheapest) return null
  const item = items.get(cheapest.itemId)
  return {
    tab: tab.name,
    itemId: cheapest.itemId,
    itemName: item?.name ?? `Item ${cheapest.itemId}`,
    icon: item?.icon ?? null,
    rarity: item?.rarity ?? null,
    quantity: cheapest.quantity,
    cost: cheapest.cost
  }
}

/** Picks every tab's cheapest option by instant-buy price, grouped per merchant. */
export function cheapestProvisionerTokens(
  merchants: readonly ProvisionerMerchant[],
  prices: ReadonlyMap<number, number>,
  items: ReadonlyMap<number, ProvisionerItem>
): ProvisionerMerchantTokens[] {
  return merchants.flatMap(({ name, location, waypoint, waypointId, tabs }) => {
    const tokens = tabs
      .flatMap((tab) => cheapestToken(tab, prices, items) ?? [])
      .sort((a, b) => a.cost - b.cost)
    return tokens.length > 0 ? [{ merchant: name, location, waypoint, waypointId, tokens }] : []
  })
}

/** Keeps only tokens under `maxCopper`, dropping merchants left without any. */
export function affordableProvisionerTokens(
  merchants: readonly ProvisionerMerchantTokens[],
  maxCopper = PROVISIONER_TOKEN_MAX_COPPER
): ProvisionerMerchantTokens[] {
  return merchants.flatMap((merchant) => {
    const tokens = merchant.tokens.filter((token) => token.cost < maxCopper)
    return tokens.length > 0 ? [{ ...merchant, tokens }] : []
  })
}
