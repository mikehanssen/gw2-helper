import { describe, expect, it } from 'vitest'
import { isObjectiveComplete, summarizePeriod } from '@shared/wizards-vault.ts'
import type { WizardsVaultObjective } from '@shared/wizards-vault.ts'

function objective(id: number, current: number, complete: number, acclaim: number, isClaimed = false): WizardsVaultObjective {
  return { id, title: `Objective ${id}`, track: 'PvE', acclaim, progressCurrent: current, progressComplete: complete, isClaimed }
}

describe('isObjectiveComplete', () => {
  it('test_isObjectiveComplete_progressReached_isTrue', () => {
    expect(isObjectiveComplete(objective(1, 5, 5, 10))).toBe(true)
  })

  it('test_isObjectiveComplete_claimedWithoutProgress_isTrue', () => {
    expect(isObjectiveComplete(objective(1, 0, 5, 10, true))).toBe(true)
  })

  it('test_isObjectiveComplete_partialProgress_isFalse', () => {
    expect(isObjectiveComplete(objective(1, 4, 5, 10))).toBe(false)
  })
})

describe('summarizePeriod', () => {
  it('test_summarizePeriod_mixedObjectives_countsDoneAndAcclaim', () => {
    const period = { meta: null, objectives: [objective(1, 1, 1, 10), objective(2, 0, 3, 15), objective(3, 2, 2, 20, true)] }

    expect(summarizePeriod(period)).toEqual({ completed: 2, total: 3, acclaimEarned: 30, acclaimAvailable: 45 })
  })

  it('test_summarizePeriod_noObjectives_isAllZero', () => {
    expect(summarizePeriod({ meta: null, objectives: [] })).toEqual({
      completed: 0,
      total: 0,
      acclaimEarned: 0,
      acclaimAvailable: 0
    })
  })
})
