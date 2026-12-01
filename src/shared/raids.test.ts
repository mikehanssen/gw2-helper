import { describe, expect, it } from 'vitest'
import { buildRaidWings, countRaidBosses, raidIdToName } from '@shared/raids.ts'

const RAIDS = [
  {
    id: 'forsaken_thicket',
    wings: [
      {
        id: 'spirit_vale',
        events: [
          { id: 'vale_guardian', type: 'Boss' },
          { id: 'spirit_woods', type: 'Checkpoint' }
        ]
      },
      { id: 'salvation_pass', events: [{ id: 'slothasor', type: 'Boss' }] }
    ]
  },
  { id: 'hall_of_chains', wings: [{ id: 'hall_of_chains', events: [{ id: 'river_of_souls', type: 'Checkpoint' }] }] }
]

describe('raidIdToName', () => {
  it('test_raidIdToName_minorWords_stayLowerCase', () => {
    expect(raidIdToName('qadim_the_peerless')).toBe('Qadim the Peerless')
    expect(raidIdToName('the_key_of_ahdashim')).toBe('The Key of Ahdashim')
  })
})

describe('buildRaidWings', () => {
  it('test_buildRaidWings_numbersWingsAcrossRaidsInOrder', () => {
    const wings = buildRaidWings(RAIDS, new Set())

    expect(wings.map((wing) => [wing.number, wing.name])).toEqual([
      [1, 'Spirit Vale'],
      [2, 'Salvation Pass'],
      [3, 'Hall of Chains']
    ])
  })

  it('test_buildRaidWings_marksClearedEncounters', () => {
    const [spiritVale] = buildRaidWings(RAIDS, new Set(['vale_guardian', 'unknown_boss']))

    expect(spiritVale?.encounters).toEqual([
      { id: 'vale_guardian', name: 'Vale Guardian', isBoss: true, isDone: true },
      { id: 'spirit_woods', name: 'Spirit Woods', isBoss: false, isDone: false }
    ])
  })
})

describe('countRaidBosses', () => {
  it('test_countRaidBosses_ignoresCheckpoints', () => {
    const wings = buildRaidWings(RAIDS, new Set(['vale_guardian', 'spirit_woods', 'river_of_souls']))

    expect(countRaidBosses(wings)).toEqual({ done: 1, total: 2 })
  })
})
