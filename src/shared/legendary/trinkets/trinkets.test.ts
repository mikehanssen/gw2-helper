import { describe, expect, it } from 'vitest'
import { ETA_RESOURCE_IDS } from '@shared/legendary/eta/catalog.ts'
import { LEGENDARY_GOALS, MANUAL_STEP_IDS, collectTrackedIds, findGoal } from '@shared/legendary/goals.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'
import { GOAL_IDS, TRINKET_IDS } from '@shared/legendary/tracker-types.ts'

const allSteps = LEGENDARY_GOALS.flatMap((goal) => goal.phases.flatMap((phase) => phase.steps))

describe('legendary trinket seed data', () => {
  it('test_trinkets_coverEveryTrinketIdInOrder', () => {
    expect(LEGENDARY_TRINKETS.map((trinket) => trinket.id)).toEqual([...TRINKET_IDS])
    expect(LEGENDARY_GOALS.map((goal) => goal.id)).toEqual([...GOAL_IDS])
  })

  it('test_findGoal_everyGoalId_resolves', () => {
    for (const goalId of GOAL_IDS) expect(findGoal(goalId).id).toBe(goalId)
  })

  it('test_steps_haveUniqueIdsPrefixedByGoalAcrossAllGoals', () => {
    const ids = allSteps.map((step) => step.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const goal of LEGENDARY_GOALS) {
      for (const step of goal.phases.flatMap((phase) => phase.steps)) expect(step.id.startsWith(`${goal.id}.`)).toBe(true)
    }
  })

  it('test_trinkets_haveUniquePhaseAndMaterialIds', () => {
    for (const trinket of LEGENDARY_TRINKETS) {
      const phaseIds = trinket.phases.map((phase) => phase.id)
      const materialIds = trinket.materials.map((material) => material.id)
      expect(new Set(phaseIds).size).toBe(phaseIds.length)
      expect(new Set(materialIds).size).toBe(materialIds.length)
    }
  })

  it('test_trinkets_endWithLegendaryCheck', () => {
    for (const trinket of LEGENDARY_TRINKETS) {
      const lastStep = trinket.phases.at(-1)?.steps.at(-1)
      expect(lastStep?.check.kind).toBe('legendary')
    }
  })

  it('test_components_onlyForMysticForgeTrinkets', () => {
    for (const trinket of LEGENDARY_TRINKETS) {
      const isForge = trinket.acquisition.kind === 'mystic-forge'
      expect(trinket.components.length).toBe(isForge ? 4 : 0)
      for (const component of trinket.components) expect(component.itemIds.length).toBeGreaterThan(0)
    }
  })

  it('test_amountChecks_havePositiveTargetsAndSources', () => {
    const checks = LEGENDARY_TRINKETS.flatMap((trinket) => [
      ...trinket.phases.flatMap((phase) => phase.steps.map((step) => step.check)),
      ...trinket.materials.map((material) => material.check)
    ])
    for (const check of checks) {
      if (check.kind !== 'amount') continue
      expect(check.perSet).toBeGreaterThan(0)
      expect(check.items.length + check.currencies.length).toBeGreaterThan(0)
      for (const source of [...check.items, ...check.currencies]) expect(source.units).toBeGreaterThan(0)
    }
  })

  it('test_materials_allHaveAnEtaResource', () => {
    const missing = LEGENDARY_GOALS.flatMap((goal) => goal.materials.map((material) => material.id)).filter(
      (id) => !ETA_RESOURCE_IDS.has(id)
    )
    expect([...new Set(missing)]).toEqual([])
  })

  it('test_etaCollectionSteps_areSingleAchievementsWithKnownSize', () => {
    for (const step of allSteps.filter((candidate) => candidate.etaResource)) {
      expect(step.check.kind === 'achievement' && step.check.ids.length === 1).toBe(true)
      expect(step.subSteps !== undefined || (step.collectionSize ?? 0) > 0).toBe(true)
    }
  })

  it('test_subSteps_onlyOnSingleAchievementStepsWithUniqueBitsMatchingIndex', () => {
    const trinketSteps = LEGENDARY_TRINKETS.flatMap((trinket) => trinket.phases.flatMap((phase) => phase.steps))
    for (const step of trinketSteps.filter((candidate) => candidate.subSteps)) {
      expect(step.check.kind === 'achievement' && step.check.ids.length === 1).toBe(true)
      expect(step.subSteps?.map((subStep) => subStep.bit)).toEqual(step.subSteps?.map((_, index) => index))
      for (const subStep of step.subSteps ?? []) {
        expect(subStep.name.length).toBeGreaterThan(0)
        expect(subStep.instruction.length).toBeGreaterThan(0)
        expect(subStep.iconUrl.startsWith('https://')).toBe(true)
      }
    }
  })

  it('test_trinketCollections_coverEveryAchievementBit', () => {
    const subStepCount = (stepId: string) => allSteps.find((step) => step.id === stepId)?.subSteps?.length
    const expected: Readonly<Record<string, number>> = {
      'aurora.awakening.tokens': 40,
      'aurora.awakening.cin': 18,
      'aurora.awakening.lessons': 14,
      'aurora.awakening.bloodstone-fen': 12,
      'aurora.awakening.ember-bay': 15,
      'aurora.awakening.bitterfrost': 14,
      'aurora.awakening.lake-doric': 16,
      'aurora.awakening.draconis-mons': 14,
      'aurora.awakening.sirens-landing': 16,
      'aurora.awakening.collection': 7,
      'aurora.empowering.collection': 21,
      'vision.access.skyscale': 4,
      'vision.awakening.istan': 7,
      'vision.awakening.sandswept': 7,
      'vision.awakening.kourna': 7,
      'vision.awakening.jahai': 7,
      'vision.awakening.thunderhead': 7,
      'vision.awakening.dragonfall': 7,
      'vision.awakening.collection': 6,
      'coalescence.unbridled.collection': 10,
      'coalescence.the-gift.collection': 18,
      'coalescence.culmination.collection': 8,
      'endless-summer.hylek.collection': 20,
      'stella-radians.shadowstones.resin': 17,
      'strife-unending.research.places': 8,
      'strife-unending.research.collection': 11
    }
    for (const [stepId, count] of Object.entries(expected)) expect([stepId, subStepCount(stepId)]).toEqual([stepId, count])
  })

  it('test_manualStepIds_includeTrinketManualSteps', () => {
    expect(MANUAL_STEP_IDS.has('aurora.access.lws3')).toBe(true)
    expect(MANUAL_STEP_IDS.has('stella-radians.galdra.forge-guard')).toBe(true)
  })

  it('test_collectTrackedIds_includesTrinketsComponentsAndCurrencies', () => {
    const tracked = collectTrackedIds()
    for (const trinket of LEGENDARY_TRINKETS) {
      expect(tracked.legendaries.has(trinket.itemId)).toBe(true)
      for (const component of trinket.components) {
        for (const itemId of component.itemIds) expect(tracked.items.has(itemId)).toBe(true)
      }
    }
    // WvW Skirmish Claim Ticket, Unbound Magic, Seasons of the Dragons, Skyscale mastery, Gift of Energy recipe.
    expect(tracked.currencies.has(26)).toBe(true)
    expect(tracked.currencies.has(32)).toBe(true)
    expect(tracked.achievements.has(5790)).toBe(true)
    expect(tracked.masteries.has(21)).toBe(true)
    expect(tracked.recipes.has(4315)).toBe(true)
  })
})
