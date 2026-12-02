import { describe, expect, it } from 'vitest'
import {
  MAP_COMPLETION_GROUPS,
  completionSummary,
  giftOfExplorationPercent,
  groupMapIds,
  mapIdSchema,
  withMapCompleted
} from '@shared/map-completion-maps.ts'

const CORE_MAP_COUNT = 31

describe('map completion maps', () => {
  it('test_groups_coreTyria_has31MapsAndGrantsGift', () => {
    const core = MAP_COMPLETION_GROUPS.find((group) => group.id === 'core')

    expect(core?.grantsGiftOfExploration).toBe(true)
    expect(core && groupMapIds(core)).toHaveLength(CORE_MAP_COUNT)
  })

  it('test_groups_mapIds_areUniqueAcrossGroups', () => {
    const ids = MAP_COMPLETION_GROUPS.flatMap(groupMapIds)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('test_mapIdSchema_knownAndUnknownIds_validates', () => {
    expect(mapIdSchema.safeParse(15).success).toBe(true)
    expect(mapIdSchema.safeParse(999_999).success).toBe(false)
  })

  it('test_completionSummary_partialGroup_countsPercent', () => {
    const lw2 = MAP_COMPLETION_GROUPS.find((group) => group.id === 'lw2')

    expect(lw2 && completionSummary(lw2, [988, 15])).toEqual({ completed: 1, total: 2, percent: 50 })
  })

  it('test_giftOfExplorationPercent_onlyCoreMapsCount', () => {
    expect(giftOfExplorationPercent([873])).toBe(0)
    expect(giftOfExplorationPercent([15])).toBeCloseTo(100 / CORE_MAP_COUNT)
  })

  it('test_withMapCompleted_toggle_returnsSortedUniqueCopy', () => {
    const current = [30, 15]

    expect(withMapCompleted(current, 18, true)).toEqual([15, 18, 30])
    expect(withMapCompleted(current, 15, true)).toEqual([15, 30])
    expect(withMapCompleted(current, 30, false)).toEqual([15])
    expect(current).toEqual([30, 15])
  })
})
