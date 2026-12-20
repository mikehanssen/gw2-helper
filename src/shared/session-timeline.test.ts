import { describe, expect, it } from 'vitest'
import { appendCheckpoint } from '@shared/session-timeline.ts'
import type { SessionCheckpoint } from '@shared/session-timeline.ts'

function checkpoint(minute: number, itemDeltas: Record<string, number> | null = {}): SessionCheckpoint {
  return {
    at: `2026-12-18T10:${String(minute).padStart(2, '0')}:00.000Z`,
    coin: { wallet: minute, delivery: 0, buyOrders: 0 },
    currencyDeltas: { '1': 1 },
    itemDeltas
  }
}

describe('appendCheckpoint', () => {
  it('test_appendCheckpoint_underLimit_appends', () => {
    expect(appendCheckpoint([checkpoint(0)], checkpoint(5), 3)).toEqual([checkpoint(0), checkpoint(5)])
  })

  it('test_appendCheckpoint_overLimit_mergesPairsKeepingTotals', () => {
    const checkpoints = [checkpoint(0), checkpoint(1, { '7': 1 }), checkpoint(2, { '7': 2 })]

    const next = appendCheckpoint(checkpoints, checkpoint(3, { '8': 1 }), 3)

    expect(next.map((entry) => entry.at)).toEqual([checkpoint(0).at, checkpoint(2).at, checkpoint(3).at])
    expect(next[1]).toMatchObject({ coin: { wallet: 2 }, currencyDeltas: { '1': 2 }, itemDeltas: { '7': 3 } })
    expect(next[2]).toEqual(checkpoint(3, { '8': 1 }))
  })

  it('test_appendCheckpoint_mergeWithUntrackedItems_keepsLaterItems', () => {
    const next = appendCheckpoint([checkpoint(0), checkpoint(1, null)], checkpoint(2, { '7': 1 }), 2)

    expect(next[1]?.itemDeltas).toEqual({ '7': 1 })
  })
})
