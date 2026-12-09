import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_ITEMS,
  checklistPeriodStart,
  checklistProgressForPeriod,
  withChecklistItemDone
} from '@shared/dashboard-checklists.ts'

const WEDNESDAY = new Date('2026-12-09T12:00:00.000Z')
const PERIOD = '2026-12-07T07:30:00.000Z'

describe('dashboard checklists', () => {
  it('test_checklistPeriodStart_provisioner_isLastWeeklyReset', () => {
    expect(checklistPeriodStart('provisioner-tokens', WEDNESDAY)).toBe(PERIOD)
  })

  it('test_checklistPeriodStart_pactAgents_isTodaysDailyReset', () => {
    expect(checklistPeriodStart('pact-agents', WEDNESDAY)).toBe('2026-12-09T00:00:00.000Z')
  })

  it('test_checklistItems_listsProvisionerTabsAndPactAgents', () => {
    expect(CHECKLIST_ITEMS['provisioner-tokens']).toContain('Pact')
    expect(CHECKLIST_ITEMS['pact-agents']).toContain('Verma Giftrender')
  })

  it('test_checklistProgressForPeriod_samePeriod_keepsTicks', () => {
    const stored = { periodStart: PERIOD, done: ['Pact'] }

    expect(checklistProgressForPeriod(stored, PERIOD)).toBe(stored)
  })

  it('test_checklistProgressForPeriod_newPeriod_clearsTicks', () => {
    expect(checklistProgressForPeriod({ periodStart: PERIOD, done: ['Pact'] }, '2026-12-14T07:30:00.000Z')).toEqual({
      periodStart: '2026-12-14T07:30:00.000Z',
      done: []
    })
  })

  it('test_withChecklistItemDone_tickTwiceThenUntick_storesOnceThenRemoves', () => {
    const twice = withChecklistItemDone(withChecklistItemDone({ periodStart: PERIOD, done: [] }, 'Pact', true), 'Pact', true)

    expect(twice.done).toEqual(['Pact'])
    expect(withChecklistItemDone(twice, 'Pact', false).done).toEqual([])
  })
})
