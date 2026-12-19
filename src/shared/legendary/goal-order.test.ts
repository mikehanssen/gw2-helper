import { describe, expect, it } from 'vitest'
import { MOUNT_GOALS } from '@shared/legendary/mounts/index.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { ARMOR_SET_IDS, MOUNT_IDS, TRINKET_IDS } from '@shared/legendary/tracker-types.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'

// The ID lists and the goal arrays are written separately (importing one from the other would be circular).
describe('goal order', () => {
  it('lists_armor_sets_in_ARMOR_SET_IDS_order', () => {
    expect(LEGENDARY_SETS.map((goal) => goal.id)).toEqual([...ARMOR_SET_IDS])
  })

  it('lists_trinkets_in_TRINKET_IDS_order', () => {
    expect(LEGENDARY_TRINKETS.map((goal) => goal.id)).toEqual([...TRINKET_IDS])
  })

  it('lists_mounts_in_MOUNT_IDS_order', () => {
    expect(MOUNT_GOALS.map((goal) => goal.id)).toEqual([...MOUNT_IDS])
  })
})
