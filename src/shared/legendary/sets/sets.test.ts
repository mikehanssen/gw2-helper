import { describe, expect, it } from 'vitest'
import { LEGENDARY_GOALS, MANUAL_STEP_IDS, collectTrackedIds } from '@shared/legendary/goals.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { ARMOR_SET_IDS, SLOTS, WEIGHTS } from '@shared/legendary/tracker-types.ts'

const allSteps = LEGENDARY_SETS.flatMap((set) => set.phases.flatMap((phase) => phase.steps))

describe('legendary set seed data', () => {
  it('test_sets_coverEverySetId', () => {
    expect(LEGENDARY_SETS.map((set) => set.id)).toEqual([...ARMOR_SET_IDS])
  })

  it('test_steps_haveUniqueIdsPrefixedBySet', () => {
    const ids = allSteps.map((step) => step.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const set of LEGENDARY_SETS) {
      for (const step of set.phases.flatMap((phase) => phase.steps)) expect(step.id.startsWith(`${set.id}.`)).toBe(true)
    }
  })

  it('test_pieces_haveUniqueIdForEveryWeightAndSlot', () => {
    for (const set of LEGENDARY_SETS) {
      const ids = WEIGHTS.flatMap((weight) => SLOTS.map((slot) => set.pieces[weight][slot]))
      expect(ids.every((id) => Number.isInteger(id) && id > 0)).toBe(true)
      expect(new Set(ids).size).toBe(WEIGHTS.length * SLOTS.length)
    }
  })

  it('test_amountChecks_haveAtLeastOneSourceAndPositiveTarget', () => {
    const checks = [
      ...allSteps.map((step) => step.check),
      ...LEGENDARY_SETS.flatMap((set) => set.materials.map((material) => material.check))
    ]
    for (const check of checks) {
      if (check.kind !== 'amount') continue
      expect(check.perSet).toBeGreaterThan(0)
      expect(check.items.length + check.currencies.length).toBeGreaterThan(0)
    }
  })

  it('test_materials_haveUniqueIdsPerSet', () => {
    for (const set of LEGENDARY_SETS) {
      const ids = set.materials.map((material) => material.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('test_manualStepIds_containManualAndSkippableStepsOnly', () => {
    const goalSteps = LEGENDARY_GOALS.flatMap((goal) => goal.phases.flatMap((phase) => phase.steps))
    const toggleable = goalSteps.filter((step) => step.check.kind === 'manual' || step.skip !== undefined)
    expect([...MANUAL_STEP_IDS].sort()).toEqual(toggleable.map((step) => step.id).sort())
    expect(MANUAL_STEP_IDS.has('obsidian.access.crafting')).toBe(true)
  })

  it('test_pieceRecipes_haveFourPartsCoveringEverySlot', () => {
    for (const set of LEGENDARY_SETS) {
      expect(set.pieceRecipe).toHaveLength(4)
      for (const part of set.pieceRecipe) {
        if (part.kind === 'slot-item') {
          for (const weight of WEIGHTS) expect(Object.keys(part.itemIds[weight]).sort()).toEqual([...SLOTS].sort())
        } else {
          expect(part.variants.flatMap((variant) => variant.slots).sort()).toEqual([...SLOTS].sort())
        }
      }
    }
  })

  it('test_collectTrackedIds_includesPiecesAndSources', () => {
    const tracked = collectTrackedIds(LEGENDARY_SETS)
    expect(tracked.legendaries.size).toBe(LEGENDARY_SETS.length * WEIGHTS.length * SLOTS.length)
    expect(tracked.items.has(19675)).toBe(true)
    expect(tracked.currencies.has(70)).toBe(true)
    expect(tracked.achievements.has(2646)).toBe(true)
    expect(tracked.masteries.has(37)).toBe(true)
    // 18 Obsidian armor recipes plus Amalgamated Rift Essence.
    expect(tracked.recipes.size).toBe(19)
    expect(tracked.recipes.has(14025)).toBe(true)
  })

  it('test_subSteps_onlyOnSingleAchievementStepsWithUniqueBitsMatchingIndex', () => {
    for (const step of allSteps.filter((candidate) => candidate.subSteps)) {
      expect(step.check.kind === 'achievement' && step.check.ids.length === 1).toBe(true)
      expect(step.subSteps?.map((subStep) => subStep.bit)).toEqual(step.subSteps?.map((_, index) => index))
    }
  })

  it('test_envoyCollections_coverEveryAchievementBit', () => {
    const subStepCount = (stepId: string) => allSteps.find((step) => step.id === stepId)?.subSteps?.length
    expect(subStepCount('perfected-envoy.envoy-i.collection')).toBe(18)
    expect(subStepCount('perfected-envoy.envoy-ii.collection')).toBe(14)
  })

  it('test_obsidianCollections_coverEveryAchievementBit', () => {
    const subStepCount = (stepId: string) => allSteps.find((step) => step.id === stepId)?.subSteps?.length
    expect(subStepCount('obsidian.collection.astral-gifts')).toBe(35)
    expect(subStepCount('obsidian.craft.quality-armor')).toBe(18)
    for (const key of ['thought', 'bearing', 'heartbeat', 'grasp', 'stride', 'footprints']) {
      expect(subStepCount(`obsidian.precursors.arcanum-${key}`)).toBe(4)
    }
  })
})
