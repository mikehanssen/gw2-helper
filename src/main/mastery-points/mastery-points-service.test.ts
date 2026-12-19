import { describe, expect, it, vi } from 'vitest'
import type { Achievement, AchievementCatalog, AchievementProgressEntry } from '@shared/achievements.ts'
import { createMasteryPointsService } from '@main/mastery-points/mastery-points-service.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { AccountMasteryPoints } from '@main/gw2/gw2-schemas.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const NOW = new Date('2026-12-01T12:00:00.000Z')

function achievement(id: number, name: string, mastery: { id: number; region: string } | null): Achievement {
  return {
    id,
    name,
    icon: null,
    description: '',
    requirement: `Complete ${name}.`,
    lockedText: '',
    flags: [],
    tiers: [{ count: 1, points: 5 }],
    bits: [],
    rewards: mastery ? [{ type: 'Mastery', id: mastery.id, count: null, region: mastery.region }] : [],
    pointCap: null
  }
}

const CATALOG: AchievementCatalog = {
  fetchedAt: NOW.toISOString(),
  groups: [{ id: 'g', name: 'Group', order: 1, categoryIds: [10, 20] }],
  categories: [
    { id: 10, name: 'Story', description: '', order: 1, icon: null, achievementIds: [1, 2, 3, 6] },
    { id: 20, name: 'Insights', description: '', order: 2, icon: null, achievementIds: [4, 5] }
  ],
  achievements: [
    achievement(1, 'Graduation Day', { id: 208, region: 'Tyria' }),
    achievement(2, 'For the Legion!', { id: 208, region: 'Tyria' }),
    achievement(3, 'Nightmare Fractal', { id: 300, region: 'Tyria' }),
    achievement(4, 'Verdant Brink Insight', { id: 114, region: 'Maguuma' }),
    achievement(5, 'Auric Basin Insight', { id: 115, region: 'Maguuma' }),
    achievement(6, 'No reward', null)
  ]
}

function entry(id: number, isDone: boolean): AchievementProgressEntry {
  return { id, current: null, max: null, isDone, bits: [], repeated: 0, isUnlocked: true }
}

function buildService({
  points = { totals: [{ region: 'Maguuma', earned: 1, spent: 1 }], unlocked: [208, 114] },
  progress = [entry(3, true)],
  isStale = false,
  gw2Overrides = {}
}: {
  points?: AccountMasteryPoints
  progress?: AchievementProgressEntry[]
  isStale?: boolean
  gw2Overrides?: Partial<Gw2Client>
} = {}) {
  const getAccountMasteryPoints = vi.fn(async () => points)
  const gw2Client = buildGw2Client({ getAccountMasteryPoints, ...gw2Overrides })
  const achievementService = {
    getCatalog: vi.fn(async () => ({ ...CATALOG, isStale })),
    getProgress: vi.fn(async () => ({ fetchedAt: NOW.toISOString(), dailyAp: null, monthlyAp: null, entries: progress }))
  }
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  const service = createMasteryPointsService({ gw2Client, getApiKey, achievementService, now: () => NOW })
  return { service, getAccountMasteryPoints, achievementService, getApiKey }
}

describe('createMasteryPointsService', () => {
  it('test_getOverview_groupsPointsByRegionInReleaseOrder', async () => {
    const { service, getApiKey, getAccountMasteryPoints } = buildService()

    const overview = await service.getOverview('a')

    expect(getApiKey).toHaveBeenCalledWith('a')
    expect(getAccountMasteryPoints).toHaveBeenCalledWith(VALID_API_KEY)
    expect(overview.fetchedAt).toBe(NOW.toISOString())
    expect(overview.regions.map((region) => [region.id, region.name])).toEqual([
      ['Tyria', 'Central Tyria'],
      ['Maguuma', 'Heart of Thorns']
    ])
  })

  it('test_getOverview_sharedMasteryId_mergesSourcesIntoOnePoint', async () => {
    const { service } = buildService()

    const [tyria] = (await service.getOverview('a')).regions

    expect(tyria?.points.map((point) => point.masteryId)).toEqual([208, 300])
    expect(tyria?.points[0]?.sources.map((source) => source.name)).toEqual(['For the Legion!', 'Graduation Day'])
    expect(tyria?.points[0]?.sources[0]).toMatchObject({ categoryId: 10, categoryName: 'Story', isDone: false })
  })

  it('test_getOverview_unlockedListOrDoneAchievement_marksPointUnlocked', async () => {
    const { service } = buildService()

    const regions = (await service.getOverview('a')).regions

    const unlocked = regions.flatMap((region) => region.points.filter((point) => point.isUnlocked).map((point) => point.masteryId))
    expect(unlocked).toEqual([208, 300, 114])
  })

  it('test_getOverview_usesApiTotalsAndFallsBackToUnlockedCount', async () => {
    const { service } = buildService()

    const [tyria, maguuma] = (await service.getOverview('a')).regions

    expect(maguuma).toMatchObject({ earned: 1, spent: 1 })
    expect(tyria).toMatchObject({ earned: 2, spent: 0 })
  })

  it('test_getOverview_staleCatalog_isFlagged', async () => {
    const { service } = buildService({ isStale: true })

    await expect(service.getOverview('a')).resolves.toMatchObject({ isCatalogStale: true })
  })

  it('test_getOverview_cachedUntilForced', async () => {
    const { service, getAccountMasteryPoints, achievementService } = buildService()

    await service.getOverview('a')
    await service.getOverview('a')
    await service.getOverview('a', { force: true })

    expect(getAccountMasteryPoints).toHaveBeenCalledTimes(2)
    expect(achievementService.getProgress).toHaveBeenLastCalledWith('a', { force: true })
  })

  it('test_getOverview_apiFailure_rejects', async () => {
    const { service } = buildService({
      gw2Overrides: {
        getAccountMasteryPoints: async () => {
          throw new Error('API down')
        }
      }
    })

    await expect(service.getOverview('a')).rejects.toThrow('API down')
  })
})
