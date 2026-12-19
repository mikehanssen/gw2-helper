import { describe, expect, it } from 'vitest'
import {
  compareMasteryRegions,
  filterMasteryPoints,
  groupMasteryPoints,
  masteryRegionName,
  unlockedCount
} from '@shared/mastery-points.ts'
import type { MasteryPoint } from '@shared/mastery-points.ts'

function point(masteryId: number, name: string, categoryName: string, isUnlocked: boolean, categoryId: number | null = null): MasteryPoint {
  return {
    masteryId,
    isUnlocked,
    sources: [{ achievementId: masteryId, name, categoryId, categoryName, requirement: '', isDone: false }]
  }
}

const POINTS: MasteryPoint[] = [
  point(1, 'Verdant Brink Insight: Creaking Cavern', 'Insights', true),
  point(2, 'Auric Basin Insight: Southwatch Creep', 'Insights', false),
  point(3, 'Hero of Tarir', 'Story', false, 42)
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
      { categoryId: null, categoryName: 'Insights', points: [POINTS[0], POINTS[1]] },
      { categoryId: 42, categoryName: 'Story', points: [POINTS[2]] }
    ])
  })

  it('test_group_firstSourceWithoutCategory_usesLaterCategoryId', () => {
    const points = [point(1, 'A', 'Story', false), point(2, 'B', 'Story', false, 7)]
    expect(groupMasteryPoints(points)[0]?.categoryId).toBe(7)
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
