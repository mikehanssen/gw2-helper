import { describe, expect, it, vi } from 'vitest'
import { DAILY_FRACTALS_CATEGORY_ID } from '@shared/fractals.ts'
import { createDailyFractalsService } from '@main/fractals/daily-fractals-service.ts'
import { VALID_API_KEY, buildAchievementDefinition, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')
const MINUTE_MS = 60 * 1000

function buildService(now: () => Date = () => START) {
  const getAchievementCategory = vi.fn(async (id: number) => ({ id, name: 'Daily Fractals', achievements: [1, 2] }))
  const getAchievements = vi.fn(async () => [
    buildAchievementDefinition({ id: 1, name: 'Daily Tier 4 Nightmare' }),
    buildAchievementDefinition({ id: 2, name: 'Daily Recommended Fractal—Scale 70' })
  ])
  const getAccountAchievementsByIds = vi.fn(async () => [
    { id: 1, done: true },
    { id: 2, done: false, current: 0, max: 1 }
  ])
  const service = createDailyFractalsService({
    gw2Client: buildGw2Client({ getAchievementCategory, getAchievements, getAccountAchievementsByIds }),
    getApiKey: async () => VALID_API_KEY,
    now
  })
  return { service, getAchievementCategory, getAccountAchievementsByIds }
}

describe('createDailyFractalsService', () => {
  it('test_getDaily_marksCompletedFromAccountAchievements', async () => {
    const { service, getAchievementCategory, getAccountAchievementsByIds } = buildService()

    const daily = await service.getDaily('a')

    expect(getAchievementCategory).toHaveBeenCalledWith(DAILY_FRACTALS_CATEGORY_ID)
    expect(getAccountAchievementsByIds).toHaveBeenCalledWith(VALID_API_KEY, [1, 2])
    expect(daily.fetchedAt).toBe(START.toISOString())
    expect(daily.fractals).toEqual([{ name: 'Nightmare', tiers: [{ achievementId: 1, isDone: true, tier: 4 }] }])
    expect(daily.recommended).toEqual([{ achievementId: 2, isDone: false, scale: 70, name: 'Kinfall' }])
  })

  it('test_getDaily_withinTtl_isCached', async () => {
    const { service, getAccountAchievementsByIds } = buildService()

    await service.getDaily('a')
    await service.getDaily('a')

    expect(getAccountAchievementsByIds).toHaveBeenCalledTimes(1)
  })

  it('test_getDaily_force_refetchesProgressButNotTodaysList', async () => {
    const { service, getAccountAchievementsByIds, getAchievementCategory } = buildService()

    await service.getDaily('a')
    await service.getDaily('a', { force: true })

    expect(getAccountAchievementsByIds).toHaveBeenCalledTimes(2)
    expect(getAchievementCategory).toHaveBeenCalledTimes(1)
  })

  it('test_getDaily_otherAccount_reusesTodaysList', async () => {
    const { service, getAchievementCategory, getAccountAchievementsByIds } = buildService()

    await service.getDaily('a')
    await service.getDaily('b')

    expect(getAchievementCategory).toHaveBeenCalledTimes(1)
    expect(getAccountAchievementsByIds).toHaveBeenCalledTimes(2)
  })

  it('test_getDaily_afterDailyReset_refetchesListEvenWithinTtl', async () => {
    let now = new Date('2026-11-30T23:58:00.000Z')
    const { service, getAchievementCategory } = buildService(() => now)

    await service.getDaily('a')
    now = new Date(now.getTime() + 3 * MINUTE_MS)
    await service.getDaily('a')

    expect(getAchievementCategory).toHaveBeenCalledTimes(2)
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getAccountAchievementsByIds } = buildService()

    await service.getDaily('a')
    service.clear('a')
    await service.getDaily('a')

    expect(getAccountAchievementsByIds).toHaveBeenCalledTimes(2)
  })
})
