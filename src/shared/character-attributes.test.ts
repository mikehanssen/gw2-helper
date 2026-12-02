import { describe, expect, it } from 'vitest'
import { calculateGearAttributes, sumAttributes } from '@shared/character-attributes.ts'

describe('calculateGearAttributes', () => {
  it('test_calculate_noGear_returnsLevel80Base', () => {
    const result = calculateGearAttributes([], 'Necromancer')

    expect(result.attributes.Power).toBe(1000)
    expect(result.armor).toBe(1000)
    expect(result.health).toBe(19_212)
    expect(result.critChancePercent).toBe(5)
    expect(result.critDamagePercent).toBe(150)
  })

  it('test_calculate_terrestrialGear_sumsAttributesAndDefense', () => {
    const result = calculateGearAttributes(
      [
        { slot: 'Coat', attributes: { Power: 141, Precision: 101, CritDamage: 105 }, defense: 330 },
        { slot: 'Amulet', attributes: { Precision: 21 }, defense: 0 }
      ],
      'Guardian'
    )

    expect(result.attributes.Power).toBe(1141)
    expect(result.attributes.Precision).toBe(1122)
    expect(result.armor).toBe(1330)
    expect(result.health).toBe(11_645)
    expect(result.critChancePercent).toBeCloseTo(5 + 122 / 21)
    expect(result.critDamagePercent).toBe(157)
  })

  it('test_calculate_aquaticAndSecondSetSlots_areIgnored', () => {
    const result = calculateGearAttributes(
      [
        { slot: 'HelmAquatic', attributes: { Power: 50 }, defense: 100 },
        { slot: 'WeaponB1', attributes: { Power: 50 }, defense: 0 }
      ],
      'Warrior'
    )

    expect(result.attributes.Power).toBe(1000)
    expect(result.armor).toBe(1000)
  })

  it('test_calculate_unknownProfessionAndAttribute_healthNullAndIgnored', () => {
    const result = calculateGearAttributes([{ slot: 'Ring1', attributes: { Luck: 5 }, defense: 0 }], 'Unknown')

    expect(result.health).toBeNull()
    expect(result.attributes).not.toHaveProperty('Luck')
  })

  it('test_calculate_durations_convertAt15PerPercent', () => {
    const result = calculateGearAttributes(
      [{ slot: 'Amulet', attributes: { ConditionDuration: 150, BoonDuration: 300 }, defense: 0 }],
      'Mesmer'
    )

    expect(result.conditionDurationPercent).toBe(10)
    expect(result.boonDurationPercent).toBe(20)
  })
})

describe('sumAttributes', () => {
  it('test_sumAttributes_overlappingKeys_addsWithoutMutating', () => {
    const first = { Power: 10 }

    expect(sumAttributes(first, { Power: 5, Vitality: 3 })).toEqual({ Power: 15, Vitality: 3 })
    expect(first).toEqual({ Power: 10 })
  })
})
