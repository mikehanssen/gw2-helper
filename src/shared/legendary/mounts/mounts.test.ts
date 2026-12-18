import { describe, expect, it } from 'vitest'
import { allocateShared } from '@shared/legendary/eta/allocate.ts'
import { ETA_RESOURCE_IDS } from '@shared/legendary/eta/catalog.ts'
import { evaluateCheck, isGoalOwned } from '@shared/legendary/evaluate.ts'
import type { EvaluationContext } from '@shared/legendary/evaluate.ts'
import { collectTrackedIds } from '@shared/legendary/goals.ts'
import { MOUNT_GOALS } from '@shared/legendary/mounts/index.ts'
import { SIEGE_TURTLE_ACHIEVEMENT as ACH, SIEGE_TURTLE_ITEM as ITEM } from '@shared/legendary/mounts/mount-ids.ts'
import { SIEGE_TURTLE } from '@shared/legendary/mounts/siege-turtle.ts'
import { buildSnapshot } from '@shared/legendary/test-fixtures.ts'
import { DEFAULT_TRACKER_STATE, MOUNT_IDS } from '@shared/legendary/tracker-types.ts'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'

type AchievementEntry = ProgressSnapshot['achievements'][string]

function achievement(overrides: Partial<AchievementEntry> = {}): AchievementEntry {
  return { current: 0, max: 8, done: false, bits: [], ...overrides }
}

function context(snapshot: ProgressSnapshot): EvaluationContext {
  return { goal: SIEGE_TURTLE, snapshot, manual: new Set() }
}

function requiredFor(materialId: string, snapshot: ProgressSnapshot): number | undefined {
  const allocation = allocateShared([SIEGE_TURTLE], snapshot, DEFAULT_TRACKER_STATE.weights, SIEGE_TURTLE.id)
  return allocation[SIEGE_TURTLE.id]?.find((material) => material.materialId === materialId)?.required
}

describe('mount seed data', () => {
  it('test_mounts_coverEveryMountIdInOrder', () => {
    expect(MOUNT_GOALS.map((mount) => mount.id)).toEqual([...MOUNT_IDS])
  })

  it('test_siegeTurtle_materialsHaveEtaResourcesAndUniqueIds', () => {
    const ids = SIEGE_TURTLE.materials.map((material) => material.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(ETA_RESOURCE_IDS.has(id)).toBe(true)
  })

  it('test_siegeTurtle_subStepBitsAreSequential', () => {
    const steps = SIEGE_TURTLE.phases.flatMap((phase) => phase.steps).filter((step) => step.subSteps)
    for (const step of steps) {
      expect(step.subSteps?.map((subStep) => subStep.bit)).toEqual(step.subSteps?.map((_, index) => index))
    }
  })

  it('test_collectTrackedIds_includesUnlockAndCollectionAchievements', () => {
    const ids = collectTrackedIds([SIEGE_TURTLE])
    for (const id of Object.values(ACH)) expect(ids.achievements.has(id)).toBe(true)
  })
})

describe('siege turtle evaluation', () => {
  const eggCheck = { kind: 'achievement-bit', id: ACH.stompingAround, bit: 0 } as const

  it('test_achievementBit_notStarted_isTodo', () => {
    expect(evaluateCheck(eggCheck, context(buildSnapshot())).status).toBe('todo')
  })

  it('test_achievementBit_currentPastBit_isDone', () => {
    const snapshot = buildSnapshot({ achievements: { [ACH.stompingAround]: achievement({ current: 1 }) } })
    expect(evaluateCheck(eggCheck, context(snapshot)).status).toBe('done')
  })

  it('test_isGoalOwned_unlockAchievementDone_isOwned', () => {
    const done = buildSnapshot({ achievements: { [ACH.stompingAround]: achievement({ current: 8, done: true }) } })
    expect(isGoalOwned(SIEGE_TURTLE, undefined, buildSnapshot())).toBe(false)
    expect(isGoalOwned(SIEGE_TURTLE, undefined, done)).toBe(true)
  })

  it('test_allocate_consumingBitDone_dropsMaterialNeed', () => {
    const fed = buildSnapshot({ achievements: { [ACH.startingSmall]: achievement({ current: 1, max: 5, bits: [1] }) } })
    expect(requiredFor('kale-leaf', buildSnapshot())).toBe(250)
    expect(requiredFor('kale-leaf', fed)).toBe(0)
  })

  it('test_allocate_collectionCurrentWithoutBit_keepsMaterialNeed', () => {
    // Collection items come in any order, so `current` alone must not mark a bit done.
    const partlyFed = achievement({ current: 3, max: 5, bits: [0, 3, 4] })
    const snapshot = buildSnapshot({ achievements: { [ACH.startingSmall]: partlyFed } })
    expect(requiredFor('kale-leaf', snapshot)).toBe(250)
  })

  it('test_allocate_oneOfTwoPlansBought_halvesKarmaNeed', () => {
    const snapshot = buildSnapshot({ achievements: { [ACH.suitingUp]: achievement({ current: 1, max: 9, bits: [2] }) } })
    expect(requiredFor('karma', snapshot)).toBe(7_000)
  })

  it('test_allocate_collectionItemInInventory_countsAsFullAmount', () => {
    const snapshot = buildSnapshot({ items: { [ITEM.boxOfChoppedKale]: 1 } })
    const allocation = allocateShared([SIEGE_TURTLE], snapshot, DEFAULT_TRACKER_STATE.weights, SIEGE_TURTLE.id)
    const kale = allocation[SIEGE_TURTLE.id]?.find((material) => material.materialId === 'kale-leaf')
    expect(kale).toMatchObject({ owned: 250, required: 250 })
  })
})
