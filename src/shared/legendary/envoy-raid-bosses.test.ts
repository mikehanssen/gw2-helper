import { describe, expect, it } from 'vitest'
import { ENVOY_RAID_BOSSES, envoyRaidBossRows } from '@shared/legendary/envoy-raid-bosses.ts'
import { ACHIEVEMENT } from '@shared/legendary/gw2-ids.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'

const ENVOY_I = String(ACHIEVEMENT.envoyArmorI)
const ENVOY_II = String(ACHIEVEMENT.envoyArmorII)

function statusOf(rows: ReturnType<typeof envoyRaidBossRows>, encounterId: string): string | undefined {
  return rows.find((row) => row.boss.encounterId === encounterId)?.status
}

describe('envoyRaidBossRows', () => {
  it('test_envoyRaidBossRows_listsTwelveObjectiveEncounters', () => {
    expect(ENVOY_RAID_BOSSES).toHaveLength(12)
  })

  it('test_envoyRaidBossRows_allBitsCollected_isDone', () => {
    const snapshot = buildSnapshot({
      achievements: { [ENVOY_I]: { current: 2, max: 18, done: false, bits: [0, 2] } }
    })

    expect(statusOf(envoyRaidBossRows(snapshot, new Set()), 'vale_guardian')).toBe('done')
  })

  it('test_envoyRaidBossRows_partialBits_isToDo', () => {
    const snapshot = buildSnapshot({
      achievements: { [ENVOY_I]: { current: 1, max: 18, done: false, bits: [13] } }
    })

    expect(statusOf(envoyRaidBossRows(snapshot, new Set()), 'keep_construct')).toBe('to-do')
  })

  it('test_envoyRaidBossRows_killedThisWeekWithoutObjective_waitsForReset', () => {
    const rows = envoyRaidBossRows(buildSnapshot(), new Set(['xera']))

    expect(statusOf(rows, 'xera')).toBe('cleared-this-week')
    expect(statusOf(rows, 'sabetha')).toBe('to-do')
  })

  it('test_envoyRaidBossRows_envoyINotDone_locksEnvoyII', () => {
    const rows = envoyRaidBossRows(buildSnapshot(), new Set(['cairn']))

    expect(statusOf(rows, 'cairn')).toBe('locked')
  })

  it('test_envoyRaidBossRows_envoyIDone_unlocksEnvoyII', () => {
    const snapshot = buildSnapshot({
      achievements: {
        [ENVOY_I]: { current: 18, max: 18, done: true, bits: [] },
        [ENVOY_II]: { current: 1, max: 14, done: false, bits: [9] }
      }
    })
    const rows = envoyRaidBossRows(snapshot, new Set(['samarog']))

    expect(statusOf(rows, 'vale_guardian')).toBe('done')
    expect(statusOf(rows, 'cairn')).toBe('done')
    expect(statusOf(rows, 'samarog')).toBe('cleared-this-week')
    expect(statusOf(rows, 'deimos')).toBe('to-do')
  })
})
