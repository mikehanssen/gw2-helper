import { describe, expect, it } from 'vitest'
import { countDailyFractals, groupDailyFractals } from '@shared/fractals.ts'

const TODAY = [
  { id: 2954, name: 'Daily Tier 1 Solid Ocean' },
  { id: 2923, name: 'Daily Tier 4 Solid Ocean' },
  { id: 3175, name: 'Daily Tier 3 Nightmare' },
  { id: 8037, name: 'Daily Recommended Fractal—Scale 50' },
  { id: 2362, name: 'Daily Recommended Fractal—Scale 1' },
  { id: 9999, name: 'Daily Something New' }
]

describe('groupDailyFractals', () => {
  it('test_groupDailyFractals_sortsRecommendedByScale', () => {
    const grouped = groupDailyFractals(TODAY, new Set([8037]))

    expect(grouped.recommended).toEqual([
      { achievementId: 2362, isDone: false, scale: 1, name: 'Volcanic' },
      { achievementId: 8037, isDone: true, scale: 50, name: 'Lonely Tower' }
    ])
  })

  it('test_groupDailyFractals_groupsTiersPerFractal', () => {
    const grouped = groupDailyFractals(TODAY, new Set([2923]))

    expect(grouped.fractals).toEqual([
      { name: 'Nightmare', tiers: [{ achievementId: 3175, isDone: false, tier: 3 }] },
      {
        name: 'Solid Ocean',
        tiers: [
          { achievementId: 2954, isDone: false, tier: 1 },
          { achievementId: 2923, isDone: true, tier: 4 }
        ]
      }
    ])
  })

  it('test_groupDailyFractals_unknownName_landsInOther', () => {
    expect(groupDailyFractals(TODAY, new Set()).other).toEqual([
      { achievementId: 9999, isDone: false, name: 'Daily Something New' }
    ])
  })

  it('test_groupDailyFractals_hyphenInsteadOfEmDash_isRecommended', () => {
    const grouped = groupDailyFractals([{ id: 1, name: 'Daily Recommended Fractal - Scale 70' }], new Set())

    expect(grouped.recommended).toEqual([{ achievementId: 1, isDone: false, scale: 70, name: 'Kinfall' }])
  })

  it('test_groupDailyFractals_unknownScale_hasNullName', () => {
    const grouped = groupDailyFractals([{ id: 1, name: 'Daily Recommended Fractal—Scale 150' }], new Set())

    expect(grouped.recommended).toEqual([{ achievementId: 1, isDone: false, scale: 150, name: null }])
  })
})

describe('countDailyFractals', () => {
  it('test_countDailyFractals_countsAllGroups', () => {
    expect(countDailyFractals(groupDailyFractals(TODAY, new Set([2954, 8037, 9999])))).toEqual({ done: 3, total: 6 })
  })
})
