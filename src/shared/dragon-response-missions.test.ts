import { describe, expect, it } from 'vitest'
import { indexCatalog } from '@shared/achievements.ts'
import type { Achievement, AchievementProgressEntry, CatalogIndex } from '@shared/achievements.ts'
import {
  DRM_COMPLETION_IDS,
  DRM_INSTANCES,
  POULTRY_PROTECTOR_ID,
  drmCompletionProgress,
  summarizeDrmInstances
} from '@shared/dragon-response-missions.ts'

const GENDARRAN = DRM_INSTANCES.find((instance) => instance.id === 'gendarran-fields')!

function buildAchievement(overrides: Partial<Achievement> = {}): Achievement {
  return {
    id: 1,
    name: 'Achievement',
    icon: null,
    description: '',
    requirement: '',
    lockedText: '',
    flags: [],
    tiers: [{ count: 1, points: 1 }],
    bits: [],
    rewards: [],
    pointCap: null,
    ...overrides
  }
}

function buildEntry(overrides: Partial<AchievementProgressEntry> = {}): AchievementProgressEntry {
  return { id: 1, current: null, max: null, isDone: false, bits: [], repeated: 0, isUnlocked: true, ...overrides }
}

function buildIndex(achievements: readonly Achievement[]): CatalogIndex {
  return indexCatalog({
    fetchedAt: '2026-12-01T00:00:00.000Z',
    groups: [{ id: 'g', name: 'Icebrood Saga', order: 1, categoryIds: [266] }],
    categories: [
      { id: 266, name: 'Champions', description: '', order: 1, icon: null, achievementIds: achievements.map((a) => a.id) }
    ],
    achievements: [...achievements]
  })
}

const gendarranAchievements: Achievement[] = [
  buildAchievement({ id: GENDARRAN.emergencyId, name: 'Emergency Dragon Responder: Gendarran Fields' }),
  buildAchievement({ id: GENDARRAN.topId, name: 'Top Dragon Responder: Gendarran Fields' }),
  buildAchievement({
    id: GENDARRAN.tideTurnerId,
    name: 'Tide Turner: Gendarran Fields',
    tiers: [
      { count: 1, points: 0 },
      { count: 3, points: 2 }
    ],
    bits: [
      { type: 'Text', id: null, text: null },
      { type: 'Text', id: null, text: 'Ebon Vanguard' },
      { type: 'Text', id: null, text: 'Kodan' },
      { type: 'Text', id: null, text: 'Flame Legion' }
    ]
  }),
  buildAchievement({ id: GENDARRAN.insightId, name: 'Champions Insight: Gendarran Fields' }),
  buildAchievement({ id: 5486, name: 'Shooting Stars' }),
  buildAchievement({
    id: POULTRY_PROTECTOR_ID,
    name: 'Poultry Protector',
    bits: Array.from({ length: 7 }, (_, i) => ({ type: 'Text', id: null, text: `Mission ${i}` }))
  })
]

function gendarranProgress(progress: readonly AchievementProgressEntry[]) {
  const result = summarizeDrmInstances(
    buildIndex(gendarranAchievements),
    new Map(progress.map((entry) => [entry.id, entry]))
  )
  return result.find((row) => row.instance.id === GENDARRAN.id)!
}

describe('summarizeDrmInstances', () => {
  it('test_summarize_noProgress_listsEveryAchievementAsMissing', () => {
    const row = gendarranProgress([])
    expect(row.achievements.map((status) => status.kind)).toEqual([
      'emergency',
      'top',
      'tide-turner',
      'insight',
      'special',
      'poultry'
    ])
    expect(row.done).toBe(0)
    expect(row.total).toBe(6)
    expect(row.achievements.find((status) => status.kind === 'special')?.name).toBe('Shooting Stars')
  })

  it('test_summarize_tideTurnerPartial_listsOnlyNamedFactionsStillNeeded', () => {
    const row = gendarranProgress([buildEntry({ id: GENDARRAN.tideTurnerId, current: 1, max: 3, bits: [1] })])
    const tideTurner = row.achievements.find((status) => status.kind === 'tide-turner')!
    expect(tideTurner.missing).toEqual(['Kodan', 'Flame Legion'])
    expect(tideTurner.current).toBe(1)
    expect(tideTurner.max).toBe(3)
  })

  it('test_summarize_completedAchievements_countAsDoneWithNothingMissing', () => {
    const row = gendarranProgress([
      buildEntry({ id: GENDARRAN.emergencyId, isDone: true }),
      buildEntry({ id: GENDARRAN.tideTurnerId, isDone: true, current: 3, max: 3 })
    ])
    expect(row.done).toBe(2)
    expect(row.achievements.find((status) => status.kind === 'tide-turner')?.missing).toEqual([])
  })

  it('test_summarize_poultryBitForThisInstance_marksPoultryDone', () => {
    const done = gendarranProgress([buildEntry({ id: POULTRY_PROTECTOR_ID, bits: [GENDARRAN.poultryBit!] })])
    const otherBit = gendarranProgress([buildEntry({ id: POULTRY_PROTECTOR_ID, bits: [0] })])
    expect(done.achievements.find((status) => status.kind === 'poultry')?.isDone).toBe(true)
    expect(otherBit.achievements.find((status) => status.kind === 'poultry')?.isDone).toBe(false)
  })

  it('test_summarize_achievementsMissingFromCatalog_areSkipped', () => {
    const result = summarizeDrmInstances(buildIndex([]), new Map())
    expect(result).toHaveLength(DRM_INSTANCES.length)
    expect(result.every((row) => row.total === 0)).toBe(true)
  })
})

describe('drmCompletionProgress', () => {
  const counts = [10, 20, 30, 40]
  const index = buildIndex(
    DRM_COMPLETION_IDS.map((id, i) => buildAchievement({ id, name: `Tier ${counts[i]}`, tiers: [{ count: counts[i]!, points: 1 }] }))
  )

  it('test_completion_midway_targetsNextUnreachedTier', () => {
    const progressById = new Map(
      DRM_COMPLETION_IDS.map((id, i) =>
        [id, buildEntry({ id, current: 23, max: counts[i]!, isDone: 23 >= counts[i]! })] as const
      )
    )
    expect(drmCompletionProgress(index, progressById)).toEqual({ current: 23, target: 30, nextName: 'Tier 30' })
  })

  it('test_completion_allTiersDone_returnsFinalTierWithoutNext', () => {
    const progressById = new Map(DRM_COMPLETION_IDS.map((id) => [id, buildEntry({ id, isDone: true })] as const))
    expect(drmCompletionProgress(index, progressById)).toEqual({ current: 40, target: 40, nextName: null })
  })

  it('test_completion_noCatalogEntries_returnsNull', () => {
    expect(drmCompletionProgress(buildIndex([]), new Map())).toBeNull()
  })
})
