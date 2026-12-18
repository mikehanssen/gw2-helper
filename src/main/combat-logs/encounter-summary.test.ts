import { describe, expect, it } from 'vitest'
import type { DpsReportUpload } from '@shared/combat-logs.ts'
import {
  EncounterSummaryError,
  parseEiDuration,
  parseEiTimestamp,
  toEncounterSummary
} from '@main/combat-logs/encounter-summary.ts'

const UPLOAD: DpsReportUpload = {
  id: 'abcd_vg',
  permalink: 'https://dps.report/abcd_vg',
  bossName: 'Vale Guardian',
  bossId: 15438,
  isCm: false,
  isSuccess: true,
  durationMs: 300_000,
  uploadedAt: '2026-12-18T20:00:00.000Z'
}

function eiPlayer(name: string, targetDps: readonly number[], extra: Record<string, unknown> = {}) {
  return {
    name,
    account: `${name}.1234`,
    profession: 'Guardian',
    group: 1,
    dpsAll: [{ dps: 99_999, damage: 1 }],
    dpsTargets: targetDps.map((dps) => [{ dps, damage: dps * 300 }]),
    defenses: [{ downCount: 1, deadCount: 0 }],
    buffUptimes: [
      { id: 740, buffData: [{ uptime: 24.5 }] },
      { id: 1187, buffData: [{ uptime: 98.1 }] }
    ],
    ...extra
  }
}

const EI_LOG = {
  fightName: 'Vale Guardian',
  durationMS: 312_345,
  success: true,
  isCM: false,
  timeStartStd: '2026-12-18 20:15:12 +01:00',
  recordedBy: 'Test Character',
  eliteInsightsVersion: '3.10.0.0',
  players: [
    eiPlayer('test-user-a', [10_000, 2_000]),
    eiPlayer('test-user-b', [30_000]),
    eiPlayer('Friendly NPC', [1], { friendlyNPC: true })
  ]
}

describe('toEncounterSummary', () => {
  it('test_toEncounterSummary_eiLog_sortsSquadByTargetDpsAndSkipsNonSquad', () => {
    const summary = toEncounterSummary(EI_LOG, UPLOAD)

    expect(summary).toMatchObject({
      uploadId: 'abcd_vg',
      bossName: 'Vale Guardian',
      isSuccess: true,
      durationMs: 312_345,
      startedAt: '2026-12-18T19:15:12.000Z',
      squadDps: 42_000
    })
    expect(summary.players.map((player) => player.name)).toEqual(['test-user-b', 'test-user-a'])
    expect(summary.players[1]).toMatchObject({
      targetDps: 12_000,
      allDps: 99_999,
      downs: 1,
      boons: { might: 24.5, quickness: 98.1, alacrity: null }
    })
  })

  it('test_toEncounterSummary_missingDurationMs_parsesDurationText', () => {
    const { durationMS: _omitted, ...log } = EI_LOG
    expect(toEncounterSummary({ ...log, duration: '05m 12s 345ms' }, UPLOAD).durationMs).toBe(312_345)
  })

  it('test_toEncounterSummary_notAnObject_throws', () => {
    expect(() => toEncounterSummary('nope', UPLOAD)).toThrow(EncounterSummaryError)
  })
})

describe('parsers', () => {
  it('test_parseEiDuration_minutesSecondsMillis', () => {
    expect(parseEiDuration('01m 02s 003ms')).toBe(62_003)
  })

  it('test_parseEiTimestamp_invalid_returnsNull', () => {
    expect(parseEiTimestamp('yesterday')).toBeNull()
    expect(parseEiTimestamp(undefined)).toBeNull()
  })
})
