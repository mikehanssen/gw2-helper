import { describe, expect, it } from 'vitest'
import type { InventoryIndex } from '@shared/inventory.ts'
import { changedItemIds, diffItemSnapshots, toItemSnapshot } from '@shared/item-session.ts'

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

    expect(toItemSnapshot(index)).toEqual({ inventory: { '1': 10, '2': 1 }, materials: { '1': 250 } })
  })
})

describe('diffItemSnapshots', () => {
  it('test_diffItemSnapshots_unchanged_returnsNothing', () => {
    const snapshot = { inventory: { '1': 5 }, materials: { '2': 9 } }

    expect(diffItemSnapshots(snapshot, snapshot, describeItem)).toEqual({ inventory: [], materials: [] })
  })

  it('test_diffItemSnapshots_gainsLossesAndNewItems_sortsBiggestGainFirst', () => {
    const start = { inventory: { '1': 5, '2': 10, '3': 1 }, materials: {} }
    const end = { inventory: { '1': 6, '2': 4, '4': 20 }, materials: {} }

    const { inventory } = diffItemSnapshots(start, end, describeItem)

    expect(inventory.map((change) => [change.itemId, change.before, change.after])).toEqual([
      [4, 0, 20],
      [1, 5, 6],
      [3, 1, 0],
      [2, 10, 4]
    ])
  })

  it('test_diffItemSnapshots_depositToStorage_showsMoveBetweenParts', () => {
    const start = { inventory: { '1': 30 }, materials: { '1': 100 } }
    const end = { inventory: {}, materials: { '1': 130 } }

    const changes = diffItemSnapshots(start, end, describeItem)

    expect(changes.inventory).toEqual([{ ...describeItem(1), before: 30, after: 0 }])
    expect(changes.materials).toEqual([{ ...describeItem(1), before: 100, after: 130 }])
  })
})

describe('changedItemIds', () => {
  it('test_changedItemIds_changesInBothParts_returnsEachIdOnce', () => {
    const start = { inventory: { '1': 1, '2': 2 }, materials: { '1': 5 } }
    const end = { inventory: { '1': 0, '2': 2 }, materials: { '1': 6, '3': 1 } }

    expect(changedItemIds(start, end).sort()).toEqual([1, 3])
  })
})
