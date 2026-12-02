import { describe, expect, it } from 'vitest'
import {
  deathsPerHour,
  displayProfession,
  filterByProfession,
  formatPlaytime,
  formatTimeSpan,
  nextBirthday,
  playtimePerDay,
  professionsOf,
  sortCharacters
} from '@shared/characters.ts'
import type { CharacterSummary } from '@shared/characters.ts'

function character(overrides: Partial<CharacterSummary> = {}): CharacterSummary {
  return {
    name: 'Test Character',
    race: 'Human',
    gender: 'Female',
    profession: 'Guardian',
    professionIcon: null,
    eliteSpecialization: null,
    level: 80,
    guild: null,
    playtimeSeconds: 3600,
    created: '2020-01-01T00:00:00Z',
    lastModified: '2026-01-01T00:00:00Z',
    deaths: 0,
    crafting: [],
    inventorySlots: { used: 0, total: 0 },
    bagSlots: { used: 0, total: 0 },
    equipmentTabsUnlocked: 0,
    buildTabsUnlocked: 0,
    ...overrides
  }
}

const NOW = new Date('2026-12-02T12:00:00Z')

describe('character formatting', () => {
  it('test_formatPlaytime_hoursAndMinutes_formatsBoth', () => {
    expect(formatPlaytime(1798 * 3600 + 10 * 60)).toBe('1,798 hours 10 minutes')
    expect(formatPlaytime(3600 + 60)).toBe('1 hour 1 minute')
  })

  it('test_formatTimeSpan_twoLargestUnits_formatsLabel', () => {
    const day = 24 * 60 * 60 * 1000
    expect(formatTimeSpan(14 * 365 * day + 95 * day)).toBe('14 years 3 months')
    expect(formatTimeSpan(2 * day + 21 * 3600 * 1000 + 5 * 60 * 1000)).toBe('2 days 21 hours')
    expect(formatTimeSpan(365 * day + 14 * day)).toBe('1 year')
    expect(formatTimeSpan(-90 * 60 * 1000)).toBe('1 hour 30 minutes')
    expect(formatTimeSpan(10_000)).toBe('less than a minute')
  })

  it('test_playtimePerDay_validCreated_dividesByDays', () => {
    expect(playtimePerDay(10 * 3600, '2026-11-22T12:00:00Z', NOW)).toBe(3600)
  })

  it('test_playtimePerDay_invalidOrFutureCreated_returnsZero', () => {
    expect(playtimePerDay(3600, 'not a date', NOW)).toBe(0)
    expect(playtimePerDay(3600, '2027-01-01T00:00:00Z', NOW)).toBe(0)
  })

  it('test_deathsPerHour_noPlaytime_returnsZero', () => {
    expect(deathsPerHour(10, 0)).toBe(0)
    expect(deathsPerHour(10, 2 * 3600)).toBe(5)
  })

  it('test_nextBirthday_laterThisYear_returnsThisYear', () => {
    expect(nextBirthday('2017-12-14T21:00:00Z', NOW)?.toISOString()).toBe('2026-12-14T21:00:00.000Z')
  })

  it('test_nextBirthday_alreadyPassed_returnsNextYear', () => {
    expect(nextBirthday('2012-08-25T19:54:00Z', NOW)?.toISOString()).toBe('2027-08-25T19:54:00.000Z')
  })

  it('test_nextBirthday_invalidDate_returnsNull', () => {
    expect(nextBirthday('', NOW)).toBeNull()
  })

  it('test_displayProfession_eliteSpecialization_prefersElite', () => {
    expect(displayProfession(character({ eliteSpecialization: { name: 'Dragonhunter', icon: null } }))).toBe(
      'Dragonhunter'
    )
    expect(displayProfession(character())).toBe('Guardian')
  })
})

describe('sortCharacters', () => {
  const characters = [
    character({ name: 'B', playtimeSeconds: 10, level: 80, deaths: 5, lastModified: '2026-01-02T00:00:00Z' }),
    character({ name: 'A', playtimeSeconds: 30, level: 40, deaths: 1, created: '2015-01-01T00:00:00Z' }),
    character({ name: 'C', playtimeSeconds: 10, level: 80, deaths: 9, lastModified: 'invalid' })
  ]

  it('test_sortCharacters_playtime_descendingWithNameTieBreak', () => {
    expect(sortCharacters(characters, 'playtime').map((c) => c.name)).toEqual(['A', 'B', 'C'])
  })

  it('test_sortCharacters_reversed_flipsOrder', () => {
    expect(sortCharacters(characters, 'deaths', true).map((c) => c.name)).toEqual(['A', 'B', 'C'])
  })

  it('test_sortCharacters_lastLogin_invalidDatesLast', () => {
    expect(sortCharacters(characters, 'last-login').map((c) => c.name)).toEqual(['B', 'A', 'C'])
  })

  it('test_sortCharacters_age_oldestFirstWithoutMutating', () => {
    const before = characters.map((c) => c.name)
    expect(sortCharacters(characters, 'age')[0]?.name).toBe('A')
    expect(characters.map((c) => c.name)).toEqual(before)
  })
})

describe('profession filters', () => {
  const characters = [character({ name: 'A', profession: 'Ranger' }), character({ name: 'B' })]

  it('test_filterByProfession_nullOrMatch_filters', () => {
    expect(filterByProfession(characters, null)).toHaveLength(2)
    expect(filterByProfession(characters, 'Ranger').map((c) => c.name)).toEqual(['A'])
  })

  it('test_professionsOf_duplicates_returnsSortedUnique', () => {
    expect(professionsOf([...characters, character()])).toEqual(['Guardian', 'Ranger'])
  })
})
