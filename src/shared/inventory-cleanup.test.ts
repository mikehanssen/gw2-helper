import { describe, expect, it } from 'vitest'
import { buildCleanupPlan, itemIdsNeedingPrices, SALVAGE_SELL_THRESHOLD_COPPER } from '@shared/inventory-cleanup.ts'
import type { CleanupGroup, CleanupPlan, CleanupPlanInput, ItemClassification, ItemPriceQuote } from '@shared/inventory-cleanup.ts'
import type { InventoryEntry, ItemLocation } from '@shared/inventory.ts'

const FETCHED_AT = '2026-12-19T10:00:00.000Z'

function bag(count: number, character = 'Test Char'): ItemLocation {
  return { kind: 'character', character, count }
}

function entry(itemId: number, rarity: string, locations: ItemLocation[] = [bag(1)]): InventoryEntry {
  const total = locations.reduce((sum, location) => sum + location.count, 0)
  return { itemId, name: `Item ${itemId}`, icon: null, rarity, total, locations }
}

function classification(overrides: Partial<ItemClassification> = {}): ItemClassification {
  return { type: 'Trophy', flags: [], vendorValue: 10, detailsType: null, ...overrides }
}

function plan(
  items: readonly [InventoryEntry, ItemClassification][],
  prices: Readonly<Record<number, ItemPriceQuote>> = {},
  extra: Partial<CleanupPlanInput> = {}
): CleanupPlan {
  return buildCleanupPlan({
    fetchedAt: FETCHED_AT,
    entries: items.map(([item]) => item),
    classifications: new Map(items.map(([item, details]) => [item.itemId, details])),
    prices: new Map(Object.entries(prices).map(([id, quote]) => [Number(id), quote])),
    ...extra
  })
}

function group(result: CleanupPlan, name: CleanupGroup) {
  const found = result.groups.find((candidate) => candidate.group === name)
  if (!found) throw new Error(`missing group ${name}`)
  return found
}

function allSuggestions(result: CleanupPlan) {
  return result.groups.flatMap((candidate) => candidate.suggestions)
}

describe('buildCleanupPlan', () => {
  it('test_build_junk_vendorSellWithTotalValue', () => {
    const result = plan([[entry(1, 'Junk', [bag(3)]), classification({ vendorValue: 25 })]])

    expect(group(result, 'sell').suggestions).toEqual([
      expect.objectContaining({ itemId: 1, action: 'vendor', count: 3, estimatedValue: 75 })
    ])
    expect(group(result, 'sell').totalValue).toBe(75)
  })

  it('test_build_tradableExoticAboveThreshold_tradingPostAfterFees', () => {
    const buy = SALVAGE_SELL_THRESHOLD_COPPER * 2
    const result = plan([[entry(2, 'Exotic'), classification({ type: 'Weapon', vendorValue: 300 })]], { 2: { buy, sell: buy + 100 } })

    expect(group(result, 'sell').suggestions).toEqual([
      expect.objectContaining({ itemId: 2, action: 'trading-post', estimatedValue: Math.floor(buy * 0.85) })
    ])
    expect(group(result, 'salvage').suggestions).toEqual([])
  })

  it('test_build_tradableRareBelowThreshold_salvage', () => {
    const result = plan([[entry(3, 'Rare'), classification({ type: 'Armor' })]], { 3: { buy: 500, sell: 600 } })

    expect(group(result, 'salvage').suggestions).toEqual([
      expect.objectContaining({ itemId: 3, action: 'salvage', estimatedValue: null, note: null })
    ])
  })

  it('test_build_accountBoundExoticWithHighPrice_salvageNotTradingPost', () => {
    const result = plan([[entry(4, 'Exotic'), classification({ type: 'Armor', flags: ['AccountBound'] })]], {
      4: { buy: SALVAGE_SELL_THRESHOLD_COPPER * 5, sell: SALVAGE_SELL_THRESHOLD_COPPER * 6 }
    })

    expect(allSuggestions(result)).toEqual([expect.objectContaining({ itemId: 4, action: 'salvage' })])
  })

  it('test_build_bindOnUseGear_salvageWithBindingNote', () => {
    const result = plan([[entry(5, 'Exotic'), classification({ type: 'Weapon', flags: ['SoulBindOnUse'] })]], {
      5: { buy: SALVAGE_SELL_THRESHOLD_COPPER * 5, sell: SALVAGE_SELL_THRESHOLD_COPPER * 6 }
    })

    const [suggestion] = group(result, 'salvage').suggestions
    expect(suggestion?.action).toBe('salvage')
    expect(suggestion?.note).toMatch(/bound/)
  })

  it('test_build_noSalvageBoundGear_vendor', () => {
    const result = plan([[entry(6, 'Masterwork'), classification({ type: 'Trinket', flags: ['NoSalvage', 'AccountBound'], vendorValue: 40 })]])

    expect(allSuggestions(result)).toEqual([expect.objectContaining({ itemId: 6, action: 'vendor', estimatedValue: 40 })])
  })

  it('test_build_noSalvageNoSellGear_notSuggested', () => {
    const result = plan([[entry(7, 'Exotic'), classification({ type: 'Back', flags: ['NoSalvage', 'NoSell'] })]])

    expect(allSuggestions(result)).toEqual([])
  })

  it('test_build_containerAndBooster_consumeGroup', () => {
    const result = plan([
      [entry(8, 'Fine'), classification({ type: 'Container' })],
      [entry(9, 'Rare'), classification({ type: 'Consumable', detailsType: 'Booster' })]
    ])

    expect(group(result, 'consume').suggestions.map((suggestion) => [suggestion.itemId, suggestion.action])).toEqual([
      [8, 'open'],
      [9, 'consume']
    ])
  })

  it('test_build_foodAndUtility_notSuggested', () => {
    const result = plan([
      [entry(10, 'Fine'), classification({ type: 'Consumable', detailsType: 'Food' })],
      [entry(11, 'Fine'), classification({ type: 'Consumable', detailsType: 'Utility' })]
    ])

    expect(allSuggestions(result)).toEqual([])
  })

  it('test_build_ascendedAndLegendary_neverSuggested', () => {
    const result = plan([
      [entry(12, 'Ascended'), classification({ type: 'Armor' })],
      [entry(13, 'Legendary'), classification({ type: 'Weapon' })]
    ])

    expect(allSuggestions(result)).toEqual([])
  })

  it('test_build_equippedAndMaterialStorage_excludedFromCount', () => {
    const locations: ItemLocation[] = [
      { kind: 'equipped', character: 'Test Char', count: 1 },
      { kind: 'bank', character: null, count: 2 }
    ]
    const result = plan([
      [entry(14, 'Rare', locations), classification({ type: 'Armor' })],
      [entry(15, 'Rare', [{ kind: 'equipped', character: 'Test Char', count: 1 }]), classification({ type: 'Armor' })],
      [entry(16, 'Junk', [{ kind: 'materials', character: null, count: 5 }]), classification()]
    ])

    expect(allSuggestions(result)).toEqual([
      expect.objectContaining({ itemId: 14, count: 2, locations: [{ kind: 'bank', character: null, count: 2 }] })
    ])
  })

  it('test_build_keepListAndMissingClassification_notSuggested', () => {
    const kept = entry(17, 'Junk')
    const unknown = entry(18, 'Junk')
    const result = buildCleanupPlan({
      fetchedAt: FETCHED_AT,
      entries: [kept, unknown],
      classifications: new Map([[17, classification()]]),
      prices: new Map(),
      keepItemIds: new Set([17])
    })

    expect(allSuggestions(result)).toEqual([])
  })

  it('test_build_otherTradables_notSuggested', () => {
    const result = plan([[entry(19, 'Rare'), classification({ type: 'CraftingMaterial' })]], { 19: { buy: 5000, sell: 6000 } })

    expect(allSuggestions(result)).toEqual([])
  })

  it('test_build_sortsByValueThenName_andKeepsGroupOrder', () => {
    const result = plan([
      [entry(20, 'Junk'), classification({ vendorValue: 5 })],
      [entry(21, 'Junk'), classification({ vendorValue: 50 })]
    ])

    expect(result.groups.map((candidate) => candidate.group)).toEqual(['sell', 'salvage', 'consume'])
    expect(group(result, 'sell').suggestions.map((suggestion) => suggestion.itemId)).toEqual([21, 20])
    expect(result.fetchedAt).toBe(FETCHED_AT)
  })

  it('test_build_doesNotMutateInputs', () => {
    const items: [InventoryEntry, ItemClassification][] = [[entry(22, 'Junk', [bag(1), { kind: 'equipped', character: 'X', count: 1 }]), classification()]]
    const snapshot = structuredClone(items)

    plan(items)

    expect(items).toEqual(snapshot)
  })
})

describe('itemIdsNeedingPrices', () => {
  it('test_pricesNeeded_onlyUnboundGearAndJunkInCandidateSlots', () => {
    const entries = [
      entry(1, 'Exotic'),
      entry(2, 'Exotic'),
      entry(3, 'Junk'),
      entry(4, 'Fine'),
      entry(5, 'Ascended'),
      entry(6, 'Rare', [{ kind: 'equipped', character: 'X', count: 1 }])
    ]
    const classifications = new Map<number, ItemClassification>([
      [1, classification({ type: 'Weapon' })],
      [2, classification({ type: 'Weapon', flags: ['AccountBound'] })],
      [3, classification()],
      [4, classification({ type: 'Container' })],
      [5, classification({ type: 'Armor' })],
      [6, classification({ type: 'Armor' })]
    ])

    expect(itemIdsNeedingPrices(entries, classifications)).toEqual([1, 3])
  })
})
