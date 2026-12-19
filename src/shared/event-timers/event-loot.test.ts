import { describe, expect, it } from 'vitest'
import { isSegmentLooted, lootRewards, summarizeDailyLoot } from '@shared/event-timers/event-loot.ts'
import type { EventMeta } from '@shared/event-timers/event-schedule.ts'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'

const MAP_META: EventMeta = {
  id: 'test-map',
  category: 'Test',
  name: 'Test Map',
  isWorldBoss: false,
  segments: {
    1: { name: 'First half', wikiPage: 'First', loot: { kind: 'map-chest', id: 'test_chest' } },
    2: { name: 'Second half', wikiPage: 'Second', loot: { kind: 'map-chest', id: 'test_chest' } },
    3: { name: 'No reward', wikiPage: 'None' }
  },
  partial: [],
  pattern: [[1, 30], [2, 30], [3, 60]]
}

const BOSS_META: EventMeta = {
  id: 'test-boss',
  category: 'Test',
  name: 'Test Bosses',
  isWorldBoss: true,
  segments: { 1: { name: 'Boss', wikiPage: 'Boss', loot: { kind: 'world-boss', id: 'test_boss' } } },
  partial: [],
  pattern: [[1, 15]]
}

describe('isSegmentLooted', () => {
  it('test_isSegmentLooted_lootedId_returnsTrue', () => {
    expect(isSegmentLooted(MAP_META.segments[1]!, new Set(['test_chest']))).toBe(true)
  })

  it('test_isSegmentLooted_segmentWithoutLoot_returnsFalse', () => {
    expect(isSegmentLooted(MAP_META.segments[3]!, new Set(['test_chest']))).toBe(false)
  })
})

describe('lootRewards', () => {
  it('test_lootRewards_namesBossBySegmentAndChestByMap', () => {
    expect(lootRewards([MAP_META, BOSS_META])).toEqual([
      { kind: 'map-chest', id: 'test_chest', name: 'Test Map' },
      { kind: 'world-boss', id: 'test_boss', name: 'Boss' }
    ])
  })
})

describe('summarizeDailyLoot', () => {
  it('test_summarizeDailyLoot_sharedChest_countsOnce', () => {
    expect(summarizeDailyLoot([MAP_META, BOSS_META], new Set(['test_chest', 'unknown_id']))).toEqual({
      worldBosses: { done: 0, total: 1 },
      metaChests: { done: 1, total: 1 }
    })
  })

  it('test_summarizeDailyLoot_realMetas_coverEveryWorldBoss', () => {
    // /v2/worldbosses lists 15 bosses; every one is on the timer.
    expect(summarizeDailyLoot(EVENT_METAS, new Set()).worldBosses.total).toBe(15)
  })
})
