import { describe, expect, it } from 'vitest'
import { goalProgress } from '@shared/legendary/derived/goal-progress.ts'
import { nextSteps } from '@shared/legendary/derived/next-steps.ts'
import { pieceSlots } from '@shared/legendary/derived/piece-slots.ts'
import { biggestGaps, shoppingList } from '@shared/legendary/derived/shopping-list.ts'
import { allocateShared } from '@shared/legendary/eta/allocate.ts'
import { AMALGAMATED_RIFT_ESSENCE_RECIPE, ARCANUM_BY_SLOT, ITEM, REFINED_ENVOY_BY_WEIGHT } from '@shared/legendary/gw2-ids.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { OBSIDIAN_SET } from '@shared/legendary/sets/obsidian.ts'
import { PERFECTED_ENVOY_SET } from '@shared/legendary/sets/perfected-envoy.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'
import type { LegendarySet, ProgressSnapshot } from '@shared/legendary/tracker-types.ts'

const WEIGHTS = { obsidian: 'heavy', 'perfected-envoy': 'heavy' } as const

function context(goal: LegendarySet, snapshot: ProgressSnapshot | null, manual: string[] = []) {
  return { goal, weight: 'heavy' as const, snapshot, manual: new Set(manual) }
}

describe('goalProgress', () => {
  it('test_goalProgress_freshAccount_startsAtFirstPhase', () => {
    const progress = goalProgress(context(OBSIDIAN_SET, buildSnapshot()))

    expect(progress).toMatchObject({ done: 0, currentPhaseIndex: 0, percentage: 0 })
    expect(progress.phases[1]?.firstStepNumber).toBe((OBSIDIAN_SET.phases[0]?.steps.length ?? 0) + 1)
  })

  it('test_goalProgress_firstPhaseDone_movesCurrentPhase', () => {
    const snapshot = buildSnapshot({ crafting: { Armorsmith: 500 }, recipes: [AMALGAMATED_RIFT_ESSENCE_RECIPE] })
    const manual = ['obsidian.access.soto']

    const progress = goalProgress(context(OBSIDIAN_SET, snapshot, manual))

    expect(progress.phases[0]?.isComplete).toBe(true)
    expect(progress.currentPhaseIndex).toBe(1)
    expect(progress.done).toBe(3)
  })

  it('test_goalProgress_skippedStep_countsAsDone', () => {
    const progress = goalProgress(context(OBSIDIAN_SET, buildSnapshot(), ['obsidian.access.crafting']))

    expect(progress.phases[0]?.results[1]).toMatchObject({ status: 'done', isSkipped: true })
  })
})

describe('pieceSlots', () => {
  it('test_pieceSlots_inArmory_isComplete', () => {
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.helm] })

    expect(pieceSlots(OBSIDIAN_SET, 'heavy', snapshot)[0]).toMatchObject({ status: 'in-armory', partsOwned: 4 })
  })

  it('test_pieceSlots_slotItemsAndGifts_dealtInSlotOrder', () => {
    const snapshot = buildSnapshot({
      items: {
        [String(ARCANUM_BY_SLOT.helm)]: 1,
        [String(ITEM.giftOfExpertise)]: 2,
        [String(ITEM.giftOfMagicalProsperity)]: 1,
        [String(ITEM.giftOfMightyProsperity)]: 1,
        [String(ITEM.giftOfStormySkies)]: 1
      }
    })

    const slots = pieceSlots(OBSIDIAN_SET, 'heavy', snapshot)

    expect(slots[0]).toMatchObject({ slot: 'helm', status: 'ready', partsOwned: 4 })
    expect(slots[1]).toMatchObject({ slot: 'shoulders', status: 'gifts', partsOwned: 1 })
    // Mighty Prosperity only fits gloves, legs and boots.
    expect(slots[3]).toMatchObject({ slot: 'gloves', partsOwned: 1 })
  })

  it('test_pieceSlots_craftedSlotsDontConsumeGifts', () => {
    const snapshot = buildSnapshot({
      legendaries: [PERFECTED_ENVOY_SET.pieces.heavy.helm],
      items: { [String(ITEM.giftOfProwess)]: 1, [String(REFINED_ENVOY_BY_WEIGHT.heavy.shoulders)]: 1 }
    })

    const slots = pieceSlots(PERFECTED_ENVOY_SET, 'heavy', snapshot)

    expect(slots[1]).toMatchObject({ slot: 'shoulders', partsOwned: 2 })
  })

  it('test_pieceSlots_untrackedSlots_getNoGifts', () => {
    const snapshot = buildSnapshot({ items: { [String(ITEM.giftOfExpertise)]: 1 } })

    const slots = pieceSlots(OBSIDIAN_SET, 'heavy', snapshot, ['coat'])

    expect(slots[0]).toMatchObject({ slot: 'helm', status: 'untracked', isTracked: false, partsOwned: 0 })
    expect(slots[2]).toMatchObject({ slot: 'coat', isTracked: true, partsOwned: 1 })
  })

  it('test_pieceSlots_untrackedButCrafted_staysInArmory', () => {
    const snapshot = buildSnapshot({ legendaries: [OBSIDIAN_SET.pieces.heavy.helm] })

    expect(pieceSlots(OBSIDIAN_SET, 'heavy', snapshot, ['coat'])[0]).toMatchObject({
      status: 'in-armory',
      isTracked: false
    })
  })

  it('test_pieceSlots_noSnapshot_allNeedGifts', () => {
    expect(pieceSlots(OBSIDIAN_SET, 'light', null).every((slot) => slot.partsOwned === 0)).toBe(true)
  })
})

describe('nextSteps', () => {
  it('test_nextSteps_interleavesGoalsAndSkipsInfoAndDone', () => {
    const goals = LEGENDARY_SETS.map((goal) => ({
      goal,
      progress: goalProgress(context(goal, buildSnapshot(), ['obsidian.access.soto']))
    }))

    const steps = nextSteps(goals, 3)

    expect(steps.map((step) => step.step.id)).toEqual([
      'obsidian.access.crafting',
      'perfected-envoy.access.expansions',
      'obsidian.access.essence-recipe'
    ])
    expect(steps[0]).toMatchObject({ phaseNumber: 1, stepNumber: 2 })
  })
})

describe('shoppingList', () => {
  const snapshot = buildSnapshot({ items: { [String(ITEM.obsidianShard)]: 400, [String(ITEM.mysticClover)]: 54 } })
  const allocation = allocateShared(LEGENDARY_SETS, snapshot, WEIGHTS, 'obsidian')

  it('test_shoppingList_missing_hidesCompleteRowsAndGroups', () => {
    const groups = shoppingList(allocation, 'obsidian', 'missing')
    const rows = groups.flatMap((group) => group.rows)

    expect(rows.some((row) => row.materialId === 'mystic-clover')).toBe(false)
    expect(groups.map((group) => group.group)).toEqual(['crafting', 'map-currency', 'wallet', 'tier6'])
  })

  it('test_shoppingList_all_includesCompleteRows', () => {
    const rows = shoppingList(allocation, 'obsidian', 'all').flatMap((group) => group.rows)

    expect(rows.find((row) => row.materialId === 'mystic-clover')).toMatchObject({ have: 54, need: 54, missing: 0 })
  })

  it('test_shoppingList_allGoals_dedupesSharedMaterials', () => {
    const rows = shoppingList(allocation, 'all', 'all').flatMap((group) => group.rows)

    expect(rows.filter((row) => row.materialId === 'obsidian-shard')).toHaveLength(1)
    expect(rows.find((row) => row.materialId === 'obsidian-shard')).toMatchObject({ have: 400, need: 600 })
  })

  it('test_biggestGaps_sortsByShortfallAcrossGoals', () => {
    const gaps = biggestGaps(allocation, 3)

    expect(gaps).toHaveLength(3)
    expect(gaps[0]?.materialId).toBe('glob-of-ectoplasm')
    expect(gaps[0]?.missing).toBeGreaterThanOrEqual(gaps[1]?.missing ?? 0)
  })
})
