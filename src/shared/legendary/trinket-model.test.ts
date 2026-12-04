import { describe, expect, it } from 'vitest'
import { itemAmount } from '@shared/legendary/check-builders.ts'
import { goalProgress } from '@shared/legendary/derived/goal-progress.ts'
import { trinketComponents } from '@shared/legendary/derived/trinket-components.ts'
import { allocateShared } from '@shared/legendary/eta/allocate.ts'
import { collectNeeds } from '@shared/legendary/eta/needs.ts'
import { countCraftedPieces, evaluateCheck, piecesTotal } from '@shared/legendary/evaluate.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'
import { OBSIDIAN_SET } from '@shared/legendary/sets/obsidian.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'
import type { LegendaryTrinket, ProgressSnapshot } from '@shared/legendary/tracker-types.ts'

const TRINKET_ITEM_ID = 900_001
const SPARK_ID = 900_002
const GIFT_ID = 900_003
const ATTUNED_GIFT_ID = 900_004

const TRINKET: LegendaryTrinket = {
  kind: 'trinket',
  id: 'aurora',
  title: 'Test trinket',
  description: '',
  summary: '',
  expansion: 'Test',
  itemId: TRINKET_ITEM_ID,
  trinketType: 'accessory',
  acquisition: { kind: 'mystic-forge' },
  components: [
    { id: 'spark', label: 'Spark', itemIds: [SPARK_ID] },
    { id: 'gift', label: 'Gift', itemIds: [GIFT_ID, ATTUNED_GIFT_ID] }
  ],
  phases: [
    {
      id: 'craft',
      title: 'Craft',
      steps: [
        { id: 'aurora.craft.clovers', label: 'Clovers', check: itemAmount(77, [[ITEM.mysticClover]]) },
        { id: 'aurora.craft.forge', label: 'Forge', check: { kind: 'legendary' } }
      ]
    }
  ],
  materials: [
    { id: 'mystic-clover', label: 'Mystic Clover', group: 'crafting', source: 'Forge', check: itemAmount(77, [[ITEM.mysticClover]]) }
  ]
}

function context(snapshot: ProgressSnapshot | null) {
  return { goal: TRINKET, snapshot, manual: new Set<string>() }
}

describe('trinket evaluation', () => {
  it('test_piecesTotal_trinket_isOne', () => {
    expect(piecesTotal(TRINKET)).toBe(1)
    expect(piecesTotal(OBSIDIAN_SET)).toBe(6)
  })

  it('test_countCraftedPieces_trinketInArmory_isOne', () => {
    expect(countCraftedPieces(TRINKET, undefined, buildSnapshot())).toBe(0)
    expect(countCraftedPieces(TRINKET, undefined, buildSnapshot({ legendaries: [TRINKET_ITEM_ID] }))).toBe(1)
  })

  it('test_amountCheck_trinketNotCrafted_usesFullTarget', () => {
    const snapshot = buildSnapshot({ items: { [String(ITEM.mysticClover)]: 40 } })
    expect(evaluateCheck(itemAmount(77, [[ITEM.mysticClover]]), context(snapshot))).toMatchObject({
      status: 'in-progress',
      current: 40,
      target: 77
    })
  })

  it('test_goalProgress_trinketInArmory_isComplete', () => {
    const progress = goalProgress(context(buildSnapshot({ legendaries: [TRINKET_ITEM_ID] })))
    expect(progress.percentage).toBe(100)
  })

  it('test_craftingCheck_explicitDiscipline_ignoresWeight', () => {
    const snapshot = buildSnapshot({ crafting: { Jeweler: 400 } })
    expect(evaluateCheck({ kind: 'crafting', rating: 400, discipline: 'Jeweler' }, context(snapshot)).status).toBe('done')
    expect(evaluateCheck({ kind: 'crafting', rating: 400 }, context(snapshot)).status).toBe('todo')
  })
})

describe('trinketComponents', () => {
  it('test_trinketComponents_anyVariantOwned_isOwned', () => {
    const snapshot = buildSnapshot({ items: { [String(ATTUNED_GIFT_ID)]: 1 } })
    expect(trinketComponents(TRINKET, snapshot).map((status) => status.isOwned)).toEqual([false, true])
  })

  it('test_trinketComponents_crafted_allOwned', () => {
    const snapshot = buildSnapshot({ legendaries: [TRINKET_ITEM_ID] })
    expect(trinketComponents(TRINKET, snapshot).every((status) => status.isOwned)).toBe(true)
  })

  it('test_trinketComponents_noSnapshot_noneOwned', () => {
    expect(trinketComponents(TRINKET, null).some((status) => status.isOwned)).toBe(false)
  })
})

describe('allocation across armor and trinkets', () => {
  const weights = { obsidian: 'heavy', 'perfected-envoy': 'heavy' } as const
  const snapshot = buildSnapshot({ items: { [String(ITEM.mysticClover)]: 60 } })

  it('test_allocate_trinketPriority_receivesStockFirst', () => {
    const allocation = allocateShared([OBSIDIAN_SET, TRINKET], snapshot, weights, 'aurora')
    expect(allocation.aurora?.find((entry) => entry.materialId === 'mystic-clover')?.owned).toBe(60)
    expect(allocation.obsidian?.find((entry) => entry.materialId === 'mystic-clover')?.owned).toBe(0)
  })

  it('test_allocate_armorPriority_trinketGetsRemainder', () => {
    const allocation = allocateShared([OBSIDIAN_SET, TRINKET], snapshot, weights, 'obsidian')
    expect(allocation.obsidian?.find((entry) => entry.materialId === 'mystic-clover')?.owned).toBe(54)
    expect(allocation.aurora?.find((entry) => entry.materialId === 'mystic-clover')?.owned).toBe(6)
  })

  it('test_allocate_craftedTrinket_requiresNothing', () => {
    const crafted = buildSnapshot({ ...snapshot, legendaries: [TRINKET_ITEM_ID] })
    const allocation = allocateShared([OBSIDIAN_SET, TRINKET], crafted, weights, 'aurora')
    expect(allocation.aurora?.every((entry) => entry.required === 0)).toBe(true)
  })
})

describe('collection needs without sub-steps', () => {
  const COLLECTION_ID = 4035
  const trinket: LegendaryTrinket = {
    ...TRINKET,
    phases: [
      {
        id: 'collection',
        title: 'Collection',
        steps: [
          {
            id: 'aurora.collection.unbridled',
            label: 'Collection',
            check: { kind: 'achievement', ids: [COLLECTION_ID] },
            etaResource: 'collection-item',
            collectionSize: 10
          }
        ]
      }
    ],
    materials: []
  }
  const remaining = (snapshot: ProgressSnapshot | null) =>
    collectNeeds(trinket, [], snapshot).find((need) => need.resourceId === 'collection-item')?.remaining ?? 0

  it('test_collectNeeds_notStarted_usesCollectionSize', () => {
    expect(remaining(buildSnapshot())).toBe(10)
  })

  it('test_collectNeeds_inProgress_usesApiMaxMinusCurrent', () => {
    const snapshot = buildSnapshot({ achievements: { [COLLECTION_ID]: { current: 4, max: 10, done: false, bits: [] } } })
    expect(remaining(snapshot)).toBe(6)
  })

  it('test_collectNeeds_done_needsNothing', () => {
    const snapshot = buildSnapshot({ achievements: { [COLLECTION_ID]: { current: 10, max: 10, done: true, bits: [] } } })
    expect(remaining(snapshot)).toBe(0)
  })
})
