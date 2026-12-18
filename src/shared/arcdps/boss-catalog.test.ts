import { describe, expect, it } from 'vitest'
import { ARCDPS_BOSSES, bossName, buildCaptureRows, captureState, setCaptured } from '@shared/arcdps/boss-catalog.ts'

const VALE_GUARDIAN = 15438
const MORDREMOTH = 15884

describe('ARCDPS_BOSSES', () => {
  it('test_catalog_speciesIdsAreUnique', () => {
    const ids = ARCDPS_BOSSES.map((boss) => boss.speciesId)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('bossName', () => {
  it('test_bossName_knownAndUnknown', () => {
    expect(bossName(VALE_GUARDIAN)).toBe('Vale Guardian')
    expect(bossName(99999)).toBe('Unknown (99999)')
  })
})

describe('captureState', () => {
  it('test_captureState_ignoreWinsOverUserListAndDefault', () => {
    const both = new Set([VALE_GUARDIAN])
    expect(captureState(VALE_GUARDIAN, both, both)).toBe('ignored')
    expect(captureState(VALE_GUARDIAN, new Set(), new Set())).toBe('default')
    expect(captureState(MORDREMOTH, new Set(), new Set())).toBe('off')
    expect(captureState(MORDREMOTH, new Set([MORDREMOTH]), new Set())).toBe('added')
  })
})

describe('buildCaptureRows', () => {
  it('test_buildCaptureRows_unknownIniIds_appendedAsCustom', () => {
    const rows = buildCaptureRows([12345], [])
    expect(rows.at(-1)).toEqual({
      speciesId: 12345,
      name: 'Unknown (12345)',
      shortCode: null,
      category: null,
      group: 'Custom IDs',
      state: 'added'
    })
  })
})

describe('setCaptured', () => {
  it('test_setCaptured_defaultOff_addsToIgnoreList', () => {
    expect(setCaptured({ userIds: [], ignoreIds: [] }, VALE_GUARDIAN, false)).toEqual({
      userIds: [],
      ignoreIds: [VALE_GUARDIAN]
    })
  })

  it('test_setCaptured_defaultBackOn_removesFromIgnoreList', () => {
    expect(setCaptured({ userIds: [], ignoreIds: [VALE_GUARDIAN] }, VALE_GUARDIAN, true)).toEqual({
      userIds: [],
      ignoreIds: []
    })
  })

  it('test_setCaptured_nonDefault_togglesUserList', () => {
    const on = setCaptured({ userIds: [], ignoreIds: [] }, MORDREMOTH, true)
    expect(on).toEqual({ userIds: [MORDREMOTH], ignoreIds: [] })
    expect(setCaptured(on, MORDREMOTH, false)).toEqual({ userIds: [], ignoreIds: [] })
  })
})
