import { describe, expect, it } from 'vitest'
import {
  countCraftedPieces,
  evaluateCheck,
  evaluateStep,
  evaluateSubSteps,
  isGoalOwned,
  summarizeProgress
} from '@shared/legendary/evaluate.ts'
import type { EvaluationContext, StepProgress } from '@shared/legendary/evaluate.ts'
import { currencyAmount, itemAmount } from '@shared/legendary/check-builders.ts'
import { OBSIDIAN_SET } from '@shared/legendary/sets/obsidian.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'


function buildContext(overrides: Partial<EvaluationContext> = {}): EvaluationContext {
  return { goal: OBSIDIAN_SET, weight: 'heavy', snapshot: buildSnapshot(), manual: new Set(), ...overrides }
}

const ITEM_ID = 19976
const HEAVY_PIECES = Object.values(OBSIDIAN_SET.pieces.heavy)

describe('evaluateCheck', () => {
  it('test_amount_weightedSources_sumsItemsAndCurrencies', () => {
    const check = currencyAmount(300, 23, [[20852, 50]])
    const snapshot = buildSnapshot({ currencies: { '23': 100 }, items: { '20852': 2 } })

    expect(evaluateCheck(check, buildContext({ snapshot }))).toEqual({
      status: 'in-progress',
      current: 200,
      target: 300,
      isManual: false
    })
  })

  it('test_amount_reachesTarget_isDone', () => {
    const snapshot = buildSnapshot({ items: { '1': 6 } })

    expect(evaluateCheck(itemAmount(6, [[1]]), buildContext({ snapshot })).status).toBe('done')
  })

  it('test_amount_piecesCrafted_scalesTargetDown', () => {
    const snapshot = buildSnapshot({ legendaries: HEAVY_PIECES.slice(0, 2) })

    expect(evaluateCheck(itemAmount(54, [[1]]), buildContext({ snapshot })).target).toBe(36)
  })

  it('test_amount_allPiecesCrafted_isDoneWithZeroTarget', () => {
    const snapshot = buildSnapshot({ legendaries: HEAVY_PIECES })

    expect(evaluateCheck(itemAmount(3, [[1]]), buildContext({ snapshot }))).toMatchObject({ status: 'done', target: 0 })
  })

  it('test_amount_nullSnapshot_isTodo', () => {
    expect(evaluateCheck(itemAmount(6, [[1]]), buildContext({ snapshot: null }))).toMatchObject({
      status: 'todo',
      current: 0
    })
  })

  it('test_achievement_singleInProgress_reportsCurrentOfMax', () => {
    const snapshot = buildSnapshot({ achievements: { '7128': { current: 10, max: 35, done: false, bits: [] } } })

    expect(evaluateCheck({ kind: 'achievement', ids: [7128] }, buildContext({ snapshot }))).toMatchObject({
      status: 'in-progress',
      current: 10,
      target: 35
    })
  })

  it('test_achievement_singleNotStarted_isTodo', () => {
    expect(evaluateCheck({ kind: 'achievement', ids: [7128] }, buildContext()).status).toBe('todo')
  })

  it('test_achievement_multiple_countsDoneOnes', () => {
    const snapshot = buildSnapshot({
      achievements: { '1': { current: 4, max: 4, done: true, bits: [] }, '2': { current: 1, max: 4, done: false, bits: [] } }
    })

    expect(evaluateCheck({ kind: 'achievement', ids: [1, 2, 3] }, buildContext({ snapshot }))).toMatchObject({
      current: 1,
      target: 3
    })
  })

  it('test_mastery_levelReached_isDoneAndOneBased', () => {
    const snapshot = buildSnapshot({ masteries: { '37': 4 } })

    expect(evaluateCheck({ kind: 'mastery', masteryId: 37, level: 4 }, buildContext({ snapshot }))).toMatchObject({
      status: 'done',
      current: 5,
      target: 5
    })
  })

  it('test_mastery_notStarted_isTodo', () => {
    expect(evaluateCheck({ kind: 'mastery', masteryId: 37, level: 4 }, buildContext()).status).toBe('todo')
  })

  it('test_recipe_anyLearned_isDone', () => {
    const snapshot = buildSnapshot({ recipes: [14079] })

    expect(evaluateCheck({ kind: 'recipe', ids: [13946, 14079] }, buildContext({ snapshot })).status).toBe('done')
    expect(evaluateCheck({ kind: 'recipe', ids: [13946] }, buildContext({ snapshot })).status).toBe('todo')
  })

  it('test_crafting_usesDisciplineForSelectedWeight', () => {
    const snapshot = buildSnapshot({ crafting: { Armorsmith: 500, Tailor: 400 } })

    expect(evaluateCheck({ kind: 'crafting', rating: 500 }, buildContext({ snapshot })).status).toBe('done')
    expect(
      evaluateCheck({ kind: 'crafting', rating: 500 }, buildContext({ snapshot, weight: 'light' }))
    ).toMatchObject({ status: 'in-progress', current: 400 })
  })

  it('test_legendary_countsOnlySelectedWeight', () => {
    const snapshot = buildSnapshot({ legendaries: [...HEAVY_PIECES.slice(0, 3), OBSIDIAN_SET.pieces.light.helm] })

    expect(evaluateCheck({ kind: 'legendary' }, buildContext({ snapshot }))).toMatchObject({ current: 3, target: 6 })
  })

  it('test_info_hasInfoStatus', () => {
    expect(evaluateCheck({ kind: 'info' }, buildContext()).status).toBe('info')
  })
})

describe('evaluateStep', () => {
  const manualStep = { id: 'obsidian.access.soto', label: 'Own SotO', check: { kind: 'manual' } as const }

  it('test_manualStep_marked_isDone', () => {
    expect(evaluateStep(manualStep, buildContext({ manual: new Set([manualStep.id]) }))).toMatchObject({
      status: 'done',
      isManual: true
    })
  })

  it('test_manualStep_unmarked_isTodo', () => {
    expect(evaluateStep(manualStep, buildContext())).toMatchObject({ status: 'todo', isManual: true })
  })
})

describe('evaluateSubSteps', () => {
  const subStep = (bit: number) => ({ bit, name: `Item ${bit}`, iconUrl: '', instruction: '' })
  const step = {
    id: 'perfected-envoy.envoy-i.collection',
    label: 'Collect',
    check: { kind: 'achievement', ids: [2646] } as const,
    subSteps: [subStep(0), subStep(1), subStep(2)]
  }

  it('test_evaluateSubSteps_completedBits_areDone', () => {
    const snapshot = buildSnapshot({ achievements: { '2646': { current: 2, max: 3, done: false, bits: [0, 2] } } })

    expect(evaluateSubSteps(step, snapshot)).toEqual([true, false, true])
  })

  it('test_evaluateSubSteps_achievementDone_marksAllDone', () => {
    const snapshot = buildSnapshot({ achievements: { '2646': { current: 3, max: 3, done: true, bits: [] } } })

    expect(evaluateSubSteps(step, snapshot)).toEqual([true, true, true])
  })

  it('test_evaluateSubSteps_notStartedOrNoSnapshot_areNotDone', () => {
    expect(evaluateSubSteps(step, buildSnapshot())).toEqual([false, false, false])
    expect(evaluateSubSteps(step, null)).toEqual([false, false, false])
  })
})

describe('countCraftedPieces', () => {
  it('test_countCraftedPieces_nullSnapshot_isZero', () => {
    expect(countCraftedPieces(OBSIDIAN_SET, 'heavy', null)).toBe(0)
  })

  it('test_countCraftedPieces_untrackedSlotCrafted_isIgnored', () => {
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.helm, OBSIDIAN_SET.pieces.heavy.coat] })

    expect(countCraftedPieces(OBSIDIAN_SET, 'heavy', snapshot, ['coat', 'boots'])).toBe(1)
  })
})

describe('tracked slots', () => {
  it('test_amount_twoSlotsTracked_needsTwoSixthsOfSet', () => {
    const check = itemAmount(600, [[ITEM_ID, 1]])

    expect(evaluateCheck(check, buildContext({ slots: ['helm', 'coat'] }))).toMatchObject({ target: 200 })
  })

  it('test_amount_trackedSlotCrafted_needsOnlyRemainingTrackedPieces', () => {
    const check = itemAmount(600, [[ITEM_ID, 1]])
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.helm] })

    expect(evaluateCheck(check, buildContext({ snapshot, slots: ['helm', 'coat'] }))).toMatchObject({ target: 100 })
  })

  it('test_legendary_twoSlotsTracked_targetsTwoPieces', () => {
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.coat] })

    expect(evaluateCheck({ kind: 'legendary' }, buildContext({ snapshot, slots: ['helm', 'coat'] }))).toMatchObject({
      current: 1,
      target: 2
    })
  })

  it('test_isGoalOwned_allTrackedSlotsCrafted_isTrue', () => {
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.helm] })

    expect(isGoalOwned(OBSIDIAN_SET, 'heavy', snapshot, ['helm'])).toBe(true)
  })
})

describe('isGoalOwned', () => {
  it('test_isGoalOwned_allSelectedWeightPieces_isTrue', () => {
    expect(isGoalOwned(OBSIDIAN_SET, 'heavy', buildSnapshot({ legendaries: HEAVY_PIECES }))).toBe(true)
  })

  it('test_isGoalOwned_partialSet_isFalse', () => {
    expect(isGoalOwned(OBSIDIAN_SET, 'heavy', buildSnapshot({ legendaries: HEAVY_PIECES.slice(0, 5) }))).toBe(false)
  })

  it('test_isGoalOwned_otherWeightComplete_isFalse', () => {
    expect(isGoalOwned(OBSIDIAN_SET, 'light', buildSnapshot({ legendaries: HEAVY_PIECES }))).toBe(false)
  })

  it('test_isGoalOwned_nullSnapshot_isFalse', () => {
    expect(isGoalOwned(OBSIDIAN_SET, 'heavy', null)).toBe(false)
  })
})

describe('summarizeProgress', () => {
  it('test_summarize_excludesInfoSteps', () => {
    const result = (status: StepProgress['status']): StepProgress => ({
      status,
      current: null,
      target: null,
      isManual: false
    })

    expect(summarizeProgress([result('done'), result('todo'), result('info'), result('in-progress')])).toEqual({
      done: 1,
      total: 3
    })
  })
})
