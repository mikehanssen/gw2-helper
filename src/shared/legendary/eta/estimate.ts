import { CLOVER_ATTEMPT_INPUTS, CLOVER_SUCCESS_RATE, findEtaResource } from '@shared/legendary/eta/catalog.ts'
import type { EtaResource, Gate } from '@shared/legendary/eta/catalog.ts'
import type { Need } from '@shared/legendary/eta/needs.ts'
import { addWeeks, nthWeeklyReset } from '@shared/legendary/eta/reset.ts'

export type RateSource = 'default' | 'override' | 'observed' | 'price'

export interface EtaLine {
  resourceId: string
  label: string
  remaining: number
  gateKind: Gate['kind']
  /** Rate in the gate's unit (per week or per hour), or the unit price in copper. */
  rate: number | null
  rateSource: RateSource
  isEstimatedDefault: boolean
  /** Calendar weeks this resource needs on its own (gates and observed pace). */
  weeks: number
  /** Playtime spent farming it. */
  hours: number
  goldCopper: number
  isMissingPrice: boolean
}

export interface Eta {
  isDone: boolean
  /** Hard calendar floor: cannot be shortened by playing more. */
  gateWeeks: number
  farmHours: number
  goldCopper: number
  /** (farm hours + gold ÷ gold per hour) ÷ play hours per week. */
  effortWeeks: number
  calendarWeeks: number
  bottleneck: string | null
  completionDate: Date | null
  lines: EtaLine[]
}

export interface EtaProfile {
  playHoursPerWeek: number
  goldPerHourCopper: number
}

export interface EstimateInput {
  needs: readonly Need[]
  profile: EtaProfile
  /** Instant-buy price per item ID in copper; missing for untradable or unpriced items. */
  prices: Readonly<Record<string, number>>
  overrides: Readonly<Record<string, number>>
  /** Observed gain per week per resource; omit for the optimistic estimate. */
  observedPerWeek?: Readonly<Record<string, number>>
  now: Date
}

const EFFORT_BOTTLENECK = 'Farming and gold'

function emptyLine(resource: EtaResource, remaining: number): EtaLine {
  return {
    resourceId: resource.id,
    label: resource.label,
    remaining,
    gateKind: resource.gate.kind,
    rate: null,
    rateSource: 'default',
    isEstimatedDefault: resource.isEstimatedDefault,
    weeks: 0,
    hours: 0,
    goldCopper: 0,
    isMissingPrice: false
  }
}

/** Hours to farm `amount` of a farm resource, honouring user overrides. */
function farmHoursFor(resourceId: string, amount: number, overrides: EstimateInput['overrides']): number {
  const resource = findEtaResource(resourceId)
  if (!resource || resource.gate.kind !== 'farm') return 0
  return amount / (overrides[resourceId] ?? resource.gate.unitsPerHour)
}

function estimateLine(resource: EtaResource, remaining: number, input: Readonly<EstimateInput>): EtaLine {
  const line = emptyLine(resource, remaining)
  const override = input.overrides[resource.id]
  const observed = input.observedPerWeek?.[resource.id]
  const gate = resource.gate

  switch (gate.kind) {
    case 'weeklyCap': {
      const cap = override ?? gate.perWeek
      // Observed pace can be slower than the cap, never faster.
      const rate = observed !== undefined ? Math.min(observed, cap) : cap
      const source: RateSource = observed !== undefined ? 'observed' : override !== undefined ? 'override' : 'default'
      return { ...line, rate, rateSource: source, weeks: Math.ceil(remaining / rate) }
    }
    case 'weeklyBoss':
      // Every missing drop can come from one full clear.
      return { ...line, weeks: 1 }
    case 'farm': {
      if (observed !== undefined) {
        return { ...line, rate: observed, rateSource: 'observed', weeks: remaining / observed }
      }
      const rate = override ?? gate.unitsPerHour
      return { ...line, rate, rateSource: override !== undefined ? 'override' : 'default', hours: remaining / rate }
    }
    case 'tradable': {
      const price = input.prices[String(gate.itemId)]
      if (price === undefined) return { ...line, isMissingPrice: true }
      return { ...line, rate: price, rateSource: 'price', goldCopper: remaining * price }
    }
    case 'vendorGold':
      return { ...line, rate: gate.copperPerUnit, rateSource: 'price', goldCopper: remaining * gate.copperPerUnit }
    case 'forge': {
      const attempts = remaining / CLOVER_SUCCESS_RATE
      const tradablePrices = CLOVER_ATTEMPT_INPUTS.tradables.map((itemId) => input.prices[String(itemId)])
      const isMissingPrice = tradablePrices.some((price) => price === undefined)
      const costPerAttempt = tradablePrices.reduce<number>((total, price) => total + (price ?? 0), 0)
      const hours =
        farmHoursFor('obsidian-shard', attempts * CLOVER_ATTEMPT_INPUTS.obsidianShards, input.overrides) +
        farmHoursFor('spirit-shard', attempts * CLOVER_ATTEMPT_INPUTS.spiritShards, input.overrides)
      return {
        ...line,
        rate: costPerAttempt / CLOVER_SUCCESS_RATE,
        rateSource: 'price',
        goldCopper: attempts * costPerAttempt,
        hours,
        isMissingPrice
      }
    }
  }
}

function completionDate(eta: Omit<Eta, 'completionDate'>, now: Date): Date | null {
  if (eta.isDone) return null
  const bottleneckLine = eta.lines.find((line) => line.label === eta.bottleneck)
  const isResetBound =
    bottleneckLine !== undefined && (bottleneckLine.gateKind === 'weeklyCap' || bottleneckLine.gateKind === 'weeklyBoss')
  return isResetBound ? nthWeeklyReset(Math.ceil(eta.gateWeeks), now) : addWeeks(now, eta.calendarWeeks)
}

/**
 * Remaining time is the maximum of the hard gates and the playtime effort, not their sum:
 * weekly gates tick on reset while farming and gold-making happen during those same weeks.
 */
export function estimate(input: Readonly<EstimateInput>): Eta {
  const lines = input.needs.flatMap((need) => {
    const resource = findEtaResource(need.resourceId)
    return resource && need.remaining > 0 ? [estimateLine(resource, need.remaining, input)] : []
  })

  const gateLine = lines.reduce<EtaLine | null>(
    (slowest, line) => (line.weeks > (slowest?.weeks ?? 0) ? line : slowest),
    null
  )
  const gateWeeks = gateLine?.weeks ?? 0
  const farmHours = lines.reduce((total, line) => total + line.hours, 0)
  const goldCopper = lines.reduce((total, line) => total + line.goldCopper, 0)
  const effortHours = farmHours + goldCopper / input.profile.goldPerHourCopper
  const effortWeeks = effortHours / input.profile.playHoursPerWeek
  const calendarWeeks = Math.max(gateWeeks, effortWeeks)
  const isDone = lines.length === 0
  const bottleneck = isDone ? null : effortWeeks > gateWeeks ? EFFORT_BOTTLENECK : (gateLine?.label ?? null)

  const result = { isDone, gateWeeks, farmHours, goldCopper, effortWeeks, calendarWeeks, bottleneck, lines }
  return { ...result, completionDate: completionDate(result, input.now) }
}

export interface EtaPair {
  /** Cap and default rates. */
  optimistic: Eta
  /** Observed rates where history allows, defaults elsewhere. */
  realistic: Eta
}

export function estimateBoth(
  input: Readonly<Omit<EstimateInput, 'observedPerWeek'>>,
  observedPerWeek: Readonly<Record<string, number>>
): EtaPair {
  return { optimistic: estimate(input), realistic: estimate({ ...input, observedPerWeek }) }
}
