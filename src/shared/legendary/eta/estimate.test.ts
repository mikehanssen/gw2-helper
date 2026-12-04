import { describe, expect, it } from 'vitest'
import { CLOVER_SUCCESS_RATE } from '@shared/legendary/eta/catalog.ts'
import { estimate, estimateBoth } from '@shared/legendary/eta/estimate.ts'
import type { EstimateInput } from '@shared/legendary/eta/estimate.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'

const NOW = new Date('2026-11-29T20:00:00Z')
const GOLD = 10_000

function buildInput(overrides: Partial<EstimateInput> = {}): EstimateInput {
  return {
    needs: [],
    profile: { playHoursPerWeek: 10, goldPerHourCopper: 20 * GOLD },
    prices: {},
    overrides: {},
    now: NOW,
    ...overrides
  }
}

describe('estimate', () => {
  it('test_estimate_nothingRemaining_isDone', () => {
    expect(estimate(buildInput())).toMatchObject({ isDone: true, calendarWeeks: 0, bottleneck: null, completionDate: null })
  })

  it('test_estimate_weeklyCap_roundsUpToResetsAndDatesFromReset', () => {
    const eta = estimate(buildInput({ needs: [{ resourceId: 'legendary-insight', remaining: 100 }] }))

    expect(eta).toMatchObject({ gateWeeks: 2, calendarWeeks: 2, bottleneck: 'Legendary Insight' })
    expect(eta.completionDate?.toISOString()).toBe('2026-12-07T07:30:00.000Z')
  })

  it('test_estimate_vendorGold_pricesAtFixedVendorCost', () => {
    const eta = estimate(buildInput({ needs: [{ resourceId: 'icy-runestone', remaining: 100 }] }))

    expect(eta.lines[0]).toMatchObject({ gateKind: 'vendorGold', rateSource: 'price', goldCopper: 100 * GOLD })
    // 100 gold at 20 gold per hour over 10 hours a week.
    expect(eta.effortWeeks).toBeCloseTo(0.5)
  })

  it('test_estimate_wvwTickets_areWeeklyCapped', () => {
    const eta = estimate(buildInput({ needs: [{ resourceId: 'wvw-skirmish-claim-ticket', remaining: 1850 }] }))

    expect(eta).toMatchObject({ gateWeeks: 6, bottleneck: 'WvW Skirmish Claim Ticket' })
  })

  it('test_estimate_gateAndEffort_takesMaxNotSum', () => {
    const eta = estimate(
      buildInput({
        needs: [
          { resourceId: 'legendary-insight', remaining: 150 },
          { resourceId: 'static-charge', remaining: 1500 }
        ],
        overrides: { 'static-charge': 150 }
      })
    )

    expect(eta.gateWeeks).toBe(2)
    expect(eta.farmHours).toBe(10)
    expect(eta.effortWeeks).toBe(1)
    expect(eta.calendarWeeks).toBe(2)
    expect(eta.bottleneck).toBe('Legendary Insight')
  })

  it('test_estimate_effortExceedsGates_namesFarmingAsBottleneck', () => {
    const eta = estimate(
      buildInput({
        needs: [
          { resourceId: 'legendary-insight', remaining: 10 },
          { resourceId: 'ancient-coin', remaining: 3000 }
        ],
        overrides: { 'ancient-coin': 100 }
      })
    )

    expect(eta).toMatchObject({ farmHours: 30, effortWeeks: 3, calendarWeeks: 3, bottleneck: 'Farming and gold' })
  })

  it('test_estimate_tradable_convertsGoldToPlaytime', () => {
    const eta = estimate(
      buildInput({
        needs: [{ resourceId: 'glob-of-ectoplasm', remaining: 100 }],
        prices: { [String(ITEM.globOfEctoplasm)]: 2000 }
      })
    )

    expect(eta.goldCopper).toBe(200_000)
    expect(eta.effortWeeks).toBeCloseTo(0.1)
  })

  it('test_estimate_tradableWithoutPrice_isFlaggedAndCostsNothing', () => {
    const eta = estimate(buildInput({ needs: [{ resourceId: 'vicious-fang', remaining: 100 }] }))

    expect(eta.lines[0]).toMatchObject({ isMissingPrice: true, goldCopper: 0 })
  })

  it('test_estimate_clovers_useExpectedForgeAttempts', () => {
    const prices = { [String(ITEM.mysticCoin)]: 20_000, [String(ITEM.globOfEctoplasm)]: 2_000 }
    const eta = estimate(buildInput({ needs: [{ resourceId: 'mystic-clover', remaining: 31 }], prices }))
    const attempts = 31 / CLOVER_SUCCESS_RATE

    expect(eta.goldCopper).toBeCloseTo(attempts * 22_000)
    // Forge inputs that cannot be bought add farm time for Obsidian and Spirit Shards.
    expect(eta.farmHours).toBeCloseTo(attempts / 50 + (attempts * 0.6) / 10)
  })

  it('test_estimate_observedSlowerThanCap_usesObserved', () => {
    const eta = estimate(
      buildInput({
        needs: [{ resourceId: 'legendary-insight', remaining: 150 }],
        observedPerWeek: { 'legendary-insight': 30 }
      })
    )

    expect(eta.gateWeeks).toBe(5)
    expect(eta.lines[0]).toMatchObject({ rate: 30, rateSource: 'observed' })
  })

  it('test_estimate_observedFasterThanCap_isCapped', () => {
    const eta = estimate(
      buildInput({
        needs: [{ resourceId: 'legendary-insight', remaining: 150 }],
        observedPerWeek: { 'legendary-insight': 500 }
      })
    )

    expect(eta.lines[0]?.rate).toBe(78)
  })

  it('test_estimate_observedFarmPace_countsAsCalendarWeeks', () => {
    const eta = estimate(
      buildInput({
        needs: [{ resourceId: 'airship-part', remaining: 1000 }],
        observedPerWeek: { 'airship-part': 250 }
      })
    )

    expect(eta).toMatchObject({ gateWeeks: 4, farmHours: 0, bottleneck: 'Airship Part' })
  })

  it('test_estimate_weeklyBoss_needsOneReset', () => {
    expect(estimate(buildInput({ needs: [{ resourceId: 'raid-collection', remaining: 5 }] })).gateWeeks).toBe(1)
  })

  it('test_estimate_override_replacesDefaultRate', () => {
    const eta = estimate(
      buildInput({ needs: [{ resourceId: 'provisioner-token', remaining: 300 }], overrides: { 'provisioner-token': 100 } })
    )

    expect(eta.lines[0]).toMatchObject({ rate: 100, rateSource: 'override', weeks: 3 })
  })

  it('test_estimate_unknownResource_isIgnored', () => {
    expect(estimate(buildInput({ needs: [{ resourceId: 'nope', remaining: 5 }] })).isDone).toBe(true)
  })
})

describe('estimateBoth', () => {
  it('test_estimateBoth_onlyRealisticUsesObservedRates', () => {
    const pair = estimateBoth(buildInput({ needs: [{ resourceId: 'legendary-insight', remaining: 150 }] }), {
      'legendary-insight': 30
    })

    expect(pair.optimistic.gateWeeks).toBe(2)
    expect(pair.realistic.gateWeeks).toBe(5)
  })
})
