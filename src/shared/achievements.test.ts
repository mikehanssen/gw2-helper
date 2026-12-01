import { describe, expect, it } from 'vitest'
import {
  ACHIEVEMENT_DAILY_AP_CAP,
  DEFAULT_TRACKED_ACHIEVEMENTS,
  earnedPoints,
  formatRequirement,
  indexCatalog,
  indexProgress,
  searchAchievements,
  summarizeAccount,
  summarizeAchievements,
  tierProgress,
  totalPoints,
  withTracking
} from '@shared/achievements.ts'
import type { Achievement, AchievementCatalog, AchievementProgressEntry } from '@shared/achievements.ts'

function buildAchievement(overrides: Partial<Achievement> = {}): Achievement {
  return {
    id: 1,
    name: 'Achievement',
    icon: null,
    description: '',
    requirement: '',
    lockedText: '',
    flags: [],
    tiers: [
      { count: 1, points: 5 },
      { count: 3, points: 5 }
    ],
    bits: [],
    rewards: [],
    pointCap: null,
    ...overrides
  }
}

function buildEntry(overrides: Partial<AchievementProgressEntry> = {}): AchievementProgressEntry {
  return { id: 1, current: null, max: null, isDone: false, bits: [], repeated: 0, isUnlocked: true, ...overrides }
}

function buildCatalog(): AchievementCatalog {
  return {
    fetchedAt: '2026-12-01T00:00:00.000Z',
    groups: [
      { id: 'b', name: 'Second', order: 2, categoryIds: [20] },
      { id: 'a', name: 'First', order: 1, categoryIds: [11, 10, 12] }
    ],
    categories: [
      { id: 10, name: 'Late', description: '', order: 5, icon: null, achievementIds: [1, 2] },
      { id: 11, name: 'Early', description: '', order: 1, icon: null, achievementIds: [2, 999] },
      { id: 12, name: 'Empty', description: '', order: 3, icon: null, achievementIds: [] },
      { id: 20, name: 'Daily', description: '', order: 1, icon: null, achievementIds: [3] }
    ],
    achievements: [
      buildAchievement({ id: 1, name: 'Sunqua Peak Fractal', requirement: 'Complete Sunqua Peak.' }),
      buildAchievement({ id: 2, name: 'Slayer', tiers: [{ count: 10, points: 10 }] }),
      buildAchievement({ id: 3, name: 'Daily Fractals', flags: ['Daily'], tiers: [{ count: 1, points: 10 }] })
    ]
  }
}

describe('indexCatalog', () => {
  it('test_indexCatalog_sortsGroupsAndCategories_dropsEmptyAndUnknown', () => {
    const index = indexCatalog(buildCatalog())

    expect(index.groups.map((group) => group.id)).toEqual(['a', 'b'])
    expect(index.groups[0]?.categoryIds).toEqual([11, 10])
    expect(index.categoriesById.get(11)?.achievementIds).toEqual([2])
  })

  it('test_indexCatalog_achievementInTwoCategories_mapsToFirstInPanelOrder', () => {
    expect(indexCatalog(buildCatalog()).categoryIdByAchievementId.get(2)).toBe(11)
  })
})

describe('tierProgress', () => {
  it('test_tierProgress_midway_reportsReachedAndNextTier', () => {
    expect(tierProgress(buildAchievement(), buildEntry({ current: 2, max: 3 }))).toEqual({
      current: 2,
      max: 3,
      tiersReached: 1,
      tiersTotal: 2,
      nextTier: { count: 3, points: 5 }
    })
  })

  it('test_tierProgress_doneWithoutCurrent_countsAllTiers', () => {
    const progress = tierProgress(buildAchievement(), buildEntry({ isDone: true }))

    expect(progress.tiersReached).toBe(2)
    expect(progress.nextTier).toBeNull()
  })

  it('test_tierProgress_noEntry_startsAtZero', () => {
    expect(tierProgress(buildAchievement(), undefined)).toMatchObject({ current: 0, max: 3, tiersReached: 0 })
  })
})

describe('formatRequirement', () => {
  it('test_formatRequirement_gap_fillsNextTierCount', () => {
    const achievement = buildAchievement({ requirement: 'Kill  centaurs.', tiers: [{ count: 10, points: 1 }, { count: 1000, points: 5 }] })

    expect(formatRequirement(achievement, tierProgress(achievement, buildEntry({ current: 50 })))).toBe('Kill 1,000 centaurs.')
  })

  it('test_formatRequirement_noGap_isUnchanged', () => {
    const achievement = buildAchievement({ requirement: 'Earn gold in 20 events.' })

    expect(formatRequirement(achievement, tierProgress(achievement, undefined))).toBe('Earn gold in 20 events.')
  })
})

describe('points', () => {
  it('test_earnedPoints_partialTiers_sumsReachedTiers', () => {
    expect(earnedPoints(buildAchievement(), buildEntry({ current: 1 }))).toBe(5)
  })

  it('test_earnedPoints_repeatable_capsAtPointCap', () => {
    const achievement = buildAchievement({ flags: ['Repeatable'], pointCap: 25 })

    expect(totalPoints(achievement)).toBe(25)
    expect(earnedPoints(achievement, buildEntry({ current: 1, repeated: 1 }))).toBe(15)
    expect(earnedPoints(achievement, buildEntry({ current: 3, repeated: 4 }))).toBe(25)
  })

  it('test_totalPoints_repeatableWithoutCap_usesTierPoints', () => {
    expect(totalPoints(buildAchievement({ flags: ['Repeatable'], pointCap: -1 }))).toBe(10)
  })

  it('test_earnedPoints_noEntry_isZero', () => {
    expect(earnedPoints(buildAchievement(), undefined)).toBe(0)
  })
})

describe('summaries', () => {
  it('test_summarizeAchievements_countsCompletedTiersAndObjectives', () => {
    const achievements = [
      buildAchievement({ id: 1, bits: [{ type: 'Text', id: null, text: 'a' }, { type: 'Item', id: 5, text: null }] }),
      buildAchievement({ id: 2 })
    ]
    const progress = indexProgress({
      fetchedAt: '',
      dailyAp: null,
      monthlyAp: null,
      entries: [buildEntry({ id: 1, current: 1, bits: [0] }), buildEntry({ id: 2, isDone: true })]
    })

    expect(summarizeAchievements(achievements, progress)).toEqual({
      completed: 1,
      total: 2,
      points: { earned: 15, total: 20 },
      tiersReached: 3,
      tiersTotal: 4,
      objectivesDone: 1,
      objectivesTotal: 2
    })
  })

  it('test_summarizeAccount_splitsPermanentAndCapsDailyAp', () => {
    const index = indexCatalog(buildCatalog())
    const summary = summarizeAccount(index, {
      fetchedAt: '',
      dailyAp: 14_000,
      monthlyAp: 2_000,
      entries: [buildEntry({ id: 2, current: 10, isDone: true }), buildEntry({ id: 3, current: 1, isDone: true })]
    })

    expect(summary).toEqual({
      completed: 2,
      total: 3,
      permanent: { earned: 10, total: 20 },
      dailyMonthly: { earned: ACHIEVEMENT_DAILY_AP_CAP, total: ACHIEVEMENT_DAILY_AP_CAP }
    })
  })

  it('test_summarizeAccount_noProgress_hasNoDailyTotals', () => {
    expect(summarizeAccount(indexCatalog(buildCatalog()), null).dailyMonthly).toBeNull()
  })
})

describe('searchAchievements', () => {
  it('test_searchAchievements_matchesNameAndRequirementCaseInsensitive', () => {
    const index = indexCatalog(buildCatalog())

    expect(searchAchievements(index, 'sunqua').map((achievement) => achievement.id)).toEqual([1])
    expect(searchAchievements(index, 'COMPLETE SUNQUA').map((achievement) => achievement.id)).toEqual([1])
  })

  it('test_searchAchievements_blankQuery_returnsNothing', () => {
    expect(searchAchievements(indexCatalog(buildCatalog()), '   ')).toEqual([])
  })
})

describe('withTracking', () => {
  it('test_withTracking_trackTwice_storesOnceKeepingOrder', () => {
    const tracked = withTracking(withTracking(DEFAULT_TRACKED_ACHIEVEMENTS, 1, true), 2, true)

    expect(withTracking(tracked, 1, true).trackedIds).toEqual([1, 2])
  })

  it('test_withTracking_untrack_removesAndDoesNotMutate', () => {
    const tracked = { trackedIds: [1, 2] }

    expect(withTracking(tracked, 1, false).trackedIds).toEqual([2])
    expect(tracked.trackedIds).toEqual([1, 2])
  })
})
