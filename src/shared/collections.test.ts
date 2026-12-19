import { describe, expect, it } from 'vitest'
import { chunk, filterGroups, matchesUnlockStatus } from '@shared/collections.ts'

describe('filterGroups', () => {
  it('filters_items_and_drops_empty_groups', () => {
    const groups = [
      { name: 'a', items: [1, 2, 3] },
      { name: 'b', items: [4] }
    ]
    expect(filterGroups(groups, 'items', (n) => n < 3)).toEqual([{ name: 'a', items: [1, 2] }])
  })

  it('does_not_mutate_the_input', () => {
    const groups = [{ items: [1, 2] }]
    filterGroups(groups, 'items', () => false)
    expect(groups).toEqual([{ items: [1, 2] }])
  })
})

describe('matchesUnlockStatus', () => {
  it('treats_missing_and_locked_alike', () => {
    expect(matchesUnlockStatus(false, 'missing')).toBe(true)
    expect(matchesUnlockStatus(false, 'locked')).toBe(true)
    expect(matchesUnlockStatus(true, 'missing')).toBe(false)
  })

  it('keeps_everything_for_all', () => {
    expect(matchesUnlockStatus(true, 'all')).toBe(true)
    expect(matchesUnlockStatus(false, 'all')).toBe(true)
  })
})

describe('chunk', () => {
  it('splits_into_slices_with_a_shorter_last_slice', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  it('returns_no_slices_for_an_empty_list', () => {
    expect(chunk([], 3)).toEqual([])
  })
})
