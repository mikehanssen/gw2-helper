import { describe, expect, it } from 'vitest'
import {
  compareMasteryRegions,
  filterMasteryPoints,
  groupMasteryPoints,
  masteryRegionName,
  unlockedCount
} from '@shared/mastery-points.ts'
import type { MasteryPoint } from '@shared/mastery-points.ts'

function point(masteryId: number, name: string, categoryName: string, isUnlocked: boolean): MasteryPoint {
  return {
    masteryId,
    isUnlocked,
    sources: [{ achievementId: masteryId, name, categoryId: null, categoryName, requirement: '', isDone: false }]
  }
}

const POINTS: MasteryPoint[] = [
  point(1, 'Verdant Brink Insight: Creaking Cavern', 'Insights', true),
  point(2, 'Auric Basin Insight: Southwatch Creep', 'Insights', false),
  point(3, 'Hero of Tarir', 'Story', false)
]

describe('filterMasteryPoints', () => {
  it('test_filter_emptyQueryAll_keepsEverything', () => {
    expect(filterMasteryPoints(POINTS, { query: ' ', status: 'all' })).toEqual(POINTS)
  })

  it('test_filter_query_matchesNameAndCategoryWords', () => {
    expect(filterMasteryPoints(POINTS, { query: 'insights auric', status: 'all' })).toEqual([POINTS[1]])
  })

  it('test_filter_status_keepsUnlockedOrMissing', () => {
    expect(filterMasteryPoints(POINTS, { query: '', status: 'unlocked' })).toEqual([POINTS[0]])
    expect(filterMasteryPoints(POINTS, { query: '', status: 'missing' })).toEqual([POINTS[1], POINTS[2]])
  })
})

describe('groupMasteryPoints', () => {
  it('test_group_byFirstSourceCategory_keepsOrder', () => {
    expect(groupMasteryPoints(POINTS)).toEqual([
      { categoryName: 'Insights', points: [POINTS[0], POINTS[1]] },
      { categoryName: 'Story', points: [POINTS[2]] }
    ])
  })
})

describe('mastery regions', () => {
  it('test_regionName_unknownRegion_fallsBackToId', () => {
    expect(masteryRegionName('Desert')).toBe('Path of Fire')
    expect(masteryRegionName('Future')).toBe('Future')
  })

  it('test_compareRegions_knownInReleaseOrderThenUnknown', () => {
    expect(['Future', 'Magic', 'Tyria', 'Maguuma'].sort(compareMasteryRegions)).toEqual(['Tyria', 'Maguuma', 'Magic', 'Future'])
  })

  it('test_unlockedCount_countsUnlockedPoints', () => {
    expect(unlockedCount(POINTS)).toBe(1)
  })
})
