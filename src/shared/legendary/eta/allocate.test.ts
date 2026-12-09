import { describe, expect, it } from 'vitest'
import { allocateEach, allocateShared } from '@shared/legendary/eta/allocate.ts'
import type { AllocatedMaterial } from '@shared/legendary/eta/allocate.ts'
import { collectNeeds } from '@shared/legendary/eta/needs.ts'
import { CURRENCY, ITEM } from '@shared/legendary/gw2-ids.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { OBSIDIAN_SET } from '@shared/legendary/sets/obsidian.ts'
import { PERFECTED_ENVOY_SET } from '@shared/legendary/sets/perfected-envoy.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'

const WEIGHTS = { obsidian: 'heavy', 'perfected-envoy': 'heavy' } as const


function material(materials: readonly AllocatedMaterial[] | undefined, id: string): AllocatedMaterial | undefined {
  return materials?.find((entry) => entry.materialId === id)
}

describe('allocateShared', () => {
  it('test_allocate_prioritySetTakesStockFirst_restGoesToOther', () => {
    const snapshot = buildSnapshot({ items: { [String(ITEM.obsidianShard)]: 400 } })

    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'perfected-envoy')

    expect(material(allocation['perfected-envoy'], 'obsidian-shard')).toMatchObject({ owned: 300, required: 300 })
    expect(material(allocation.obsidian, 'obsidian-shard')).toMatchObject({ owned: 100, required: 300 })
  })

  it('test_allocate_flippedPriority_flipsWhoIsCovered', () => {
    const snapshot = buildSnapshot({ items: { [String(ITEM.obsidianShard)]: 400 } })

    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'obsidian')

    expect(material(allocation.obsidian, 'obsidian-shard')?.owned).toBe(300)
    expect(material(allocation['perfected-envoy'], 'obsidian-shard')?.owned).toBe(100)
  })

  it('test_allocate_setSpecificIntermediates_creditOnlyTheirSet', () => {
    // Two Gifts of Prowess already hold 50 Legendary Insights.
    const snapshot = buildSnapshot({
      items: { [String(ITEM.giftOfProwess)]: 2 },
      currencies: { [String(CURRENCY.legendaryInsight)]: 20 }
    })

    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'obsidian')

    expect(material(allocation['perfected-envoy'], 'legendary-insight')).toMatchObject({ owned: 70, required: 150 })
  })

  it('test_allocate_craftedPieces_shrinkRequired', () => {
    const snapshot = buildSnapshot({ legendaries: Object.values(OBSIDIAN_SET.pieces.heavy).slice(0, 3) })

    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'perfected-envoy')

    expect(material(allocation.obsidian, 'mystic-clover')?.required).toBe(27)
  })

  it('test_allocate_nullSnapshot_ownsNothing', () => {
    const allocation = allocateShared(LEGENDARY_SETS, null, WEIGHTS, 'perfected-envoy')

    expect(allocation.obsidian?.every((entry) => entry.owned === 0)).toBe(true)
  })

  it('test_allocate_subsetOfSlotsTracked_scalesRequiredDown', () => {
    const full = allocateShared(LEGENDARY_SETS, null, WEIGHTS, 'obsidian')
    const slots = { obsidian: ['helm', 'coat', 'boots'], 'perfected-envoy': ['helm'] } as const
    const partial = allocateShared(LEGENDARY_SETS, null, WEIGHTS, 'obsidian', slots)

    const fullShards = material(full.obsidian, 'obsidian-shard')?.required ?? 0
    expect(material(partial.obsidian, 'obsidian-shard')?.required).toBe(Math.ceil(fullShards / 2))
  })
})

describe('allocateEach', () => {
  it('test_allocateEach_sharedStock_countsFullStockForEveryGoal', () => {
    const snapshot = buildSnapshot({
      items: { [String(ITEM.mysticClover)]: 60 },
      currencies: { [String(CURRENCY.provisionerToken)]: 250 }
    })

    const allocation = allocateEach(LEGENDARY_SETS, snapshot, WEIGHTS)

    expect(material(allocation.obsidian, 'mystic-clover')).toMatchObject({ owned: 54, required: 54 })
    expect(material(allocation['perfected-envoy'], 'mystic-clover')).toMatchObject({ owned: 60, required: 90 })
    expect(material(allocation.obsidian, 'provisioner-token')?.owned).toBe(250)
    expect(material(allocation['perfected-envoy'], 'provisioner-token')?.owned).toBe(250)
  })

  it('test_allocateEach_nullSnapshot_ownsNothing', () => {
    const allocation = allocateEach(LEGENDARY_SETS, null, WEIGHTS)

    expect(allocation.obsidian?.every((entry) => entry.owned === 0)).toBe(true)
  })
})

describe('collectNeeds', () => {
  it('test_collectNeeds_includesMaterialsCollectionsAndMastery', () => {
    const snapshot = buildSnapshot({ masteries: { '37': 2 } })
    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'perfected-envoy')

    const needs = collectNeeds(OBSIDIAN_SET, allocation.obsidian ?? [], snapshot)

    expect(needs.find((need) => need.resourceId === 'mastery-xp')?.remaining).toBe(2_159_000 + 2_540_000)
    expect(needs.find((need) => need.resourceId === 'collection-item')?.remaining).toBe(24)
    expect(needs.find((need) => need.resourceId === 'mystic-clover')?.remaining).toBe(54)
  })

  it('test_collectNeeds_envoyRaidItems_countMissingBits', () => {
    const snapshot = buildSnapshot({
      achievements: { '2646': { current: 3, max: 18, done: false, bits: [0, 1, 2] } }
    })
    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'perfected-envoy')

    const needs = collectNeeds(PERFECTED_ENVOY_SET, allocation['perfected-envoy'] ?? [], snapshot)

    expect(needs.find((need) => need.resourceId === 'raid-collection')?.remaining).toBe(15)
  })

  it('test_collectNeeds_everythingDone_isEmpty', () => {
    const snapshot = buildSnapshot({ legendaries: Object.values(PERFECTED_ENVOY_SET.pieces.heavy) })
    const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'perfected-envoy')
    const allBitsDone = { current: 1, max: 1, done: true, bits: [] }
    const doneSnapshot = buildSnapshot({
      ...snapshot,
      achievements: { '2646': allBitsDone, '3012': allBitsDone }
    })

    expect(collectNeeds(PERFECTED_ENVOY_SET, allocation['perfected-envoy'] ?? [], doneSnapshot)).toEqual([])
  })
})
