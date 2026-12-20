import { describe, expect, it } from 'vitest'
import type { InventoryIndex } from '@shared/inventory.ts'
import {
  addSignedCounts,
  changedItemIds,
  diffItemSnapshots,
  diffItemTotals,
  netItemDeltas,
  toItemSnapshot
} from '@shared/item-session.ts'
import { buildItemChange, buildItemChanges, buildItemSnapshot } from '@shared/session-test-fixtures.ts'

function describeItem(itemId: number) {
  return { itemId, name: `Item ${itemId}`, icon: null, rarity: null }
}

describe('toItemSnapshot', () => {
  it('test_toItemSnapshot_mixedLocations_splitsMaterialsFromEverythingElse', () => {
    const index: InventoryIndex = {
      fetchedAt: '2026-12-18T10:00:00.000Z',
      entries: [
        {
          ...describeItem(1),
          total: 260,
          locations: [
            { kind: 'materials', character: null, count: 250 },
            { kind: 'character', character: 'Test Char', count: 7 },
            { kind: 'bank', character: null, count: 3 }
          ]
        },
        { ...describeItem(2), total: 1, locations: [{ kind: 'equipped', character: 'Test Char', count: 1 }] }
      ]
    }

    expect(toItemSnapshot(index)).toEqual(buildItemSnapshot({ inventory: { '1': 10, '2': 1 }, materials: { '1': 250 } }))
  })
})

describe('diffItemSnapshots', () => {
  it('test_diffItemSnapshots_unchanged_returnsNothing', () => {
    const snapshot = buildItemSnapshot({ inventory: { '1': 5 }, materials: { '2': 9 } })

    expect(diffItemSnapshots(snapshot, snapshot, describeItem)).toEqual(buildItemChanges())
  })

  it('test_diffItemSnapshots_gainsLossesAndNewItems_sortsBiggestGainFirst', () => {
    const start = buildItemSnapshot({ inventory: { '1': 5, '2': 10, '3': 1 }, materials: {} })
    const end = buildItemSnapshot({ inventory: { '1': 6, '2': 4, '4': 20 }, materials: {} })

    const { inventory } = diffItemSnapshots(start, end, describeItem)

    expect(inventory.map((change) => [change.itemId, change.before, change.after])).toEqual([
      [4, 0, 20],
      [1, 5, 6],
      [3, 1, 0],
      [2, 10, 4]
    ])
  })

  it('test_diffItemSnapshots_depositToStorage_showsMoveBetweenParts', () => {
    const start = buildItemSnapshot({ inventory: { '1': 30 }, materials: { '1': 100 } })
    const end = buildItemSnapshot({ inventory: {}, materials: { '1': 130 } })

    const changes = diffItemSnapshots(start, end, describeItem)

    expect(changes.inventory).toEqual([{ ...describeItem(1), before: 30, after: 0 }])
    expect(changes.materials).toEqual([{ ...describeItem(1), before: 100, after: 130 }])
  })
})

describe('changedItemIds', () => {
  it('test_changedItemIds_changesInBothParts_returnsEachIdOnce', () => {
    const start = buildItemSnapshot({ inventory: { '1': 1, '2': 2 }, materials: { '1': 5 } })
    const end = buildItemSnapshot({ inventory: { '1': 0, '2': 2 }, materials: { '1': 6, '3': 1 } })

    expect(changedItemIds(start, end).sort()).toEqual([1, 3])
  })
})

describe('toItemSnapshot with the Trading Post', () => {
  it('test_toItemSnapshot_tradingPostItems_keepsDeliveryAndListingsApart', () => {
    const index: InventoryIndex = { fetchedAt: '', entries: [] }

    const snapshot = toItemSnapshot(index, { delivery: { '5': 2 }, listings: { '6': 1 } })

    expect(snapshot).toEqual(buildItemSnapshot({ delivery: { '5': 2 }, listings: { '6': 1 } }))
  })
})

describe('netItemDeltas', () => {
  it('test_netItemDeltas_listingAnItem_netsToZero', () => {
    const changes = buildItemChanges({ inventory: [buildItemChange(1, 3, 2)], listings: [buildItemChange(1, 0, 1)] })

    expect(netItemDeltas(changes).size).toBe(0)
  })

  it('test_netItemDeltas_gainsAcrossParts_sumsPerItem', () => {
    const changes = buildItemChanges({ inventory: [buildItemChange(1, 0, 2)], delivery: [buildItemChange(1, 0, 3)] })

    expect(netItemDeltas(changes)).toEqual(new Map([[1, 5]]))
  })
})

describe('diffItemTotals', () => {
  it('test_diffItemTotals_movesAndGains_returnsOnlyNetChanges', () => {
    const start = buildItemSnapshot({ inventory: { '1': 10 }, materials: { '2': 4 } })
    const end = buildItemSnapshot({ materials: { '1': 10, '2': 1 }, delivery: { '3': 2 } })

    expect(diffItemTotals(start, end)).toEqual({ '2': -3, '3': 2 })
  })
})

describe('addSignedCounts', () => {
  it('test_addSignedCounts_oppositeChanges_dropsZeroEntries', () => {
    expect(addSignedCounts({ '1': 2, '2': -1 }, { '1': -2, '3': 4 })).toEqual({ '2': -1, '3': 4 })
  })
})
