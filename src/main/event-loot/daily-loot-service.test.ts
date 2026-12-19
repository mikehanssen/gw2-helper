import { describe, expect, it, vi } from 'vitest'
import { createDailyLootService } from '@main/event-loot/daily-loot-service.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')
const MINUTE_MS = 60 * 1000

function buildService(now: () => Date = () => START) {
  const getAccountWorldBosses = vi.fn(async () => ['shadow_behemoth'])
  const getAccountMapChests = vi.fn(async () => ['auric_basin_heros_choice_chest'])
  const service = createDailyLootService({
    gw2Client: buildGw2Client({ getAccountWorldBosses, getAccountMapChests }),
    getApiKey: async () => VALID_API_KEY,
    now
  })
  return { service, getAccountWorldBosses, getAccountMapChests }
}

describe('createDailyLootService', () => {
  it('test_getDaily_combinesWorldBossesAndMapChests', async () => {
    const { service, getAccountMapChests } = buildService()

    await expect(service.getDaily('a')).resolves.toEqual({
      fetchedAt: START.toISOString(),
      lootedIds: ['shadow_behemoth', 'auric_basin_heros_choice_chest']
    })
    expect(getAccountMapChests).toHaveBeenCalledWith(VALID_API_KEY)
  })

  it('test_getDaily_withinTtl_isCached', async () => {
    const { service, getAccountWorldBosses } = buildService()

    await service.getDaily('a')
    await service.getDaily('a')

    expect(getAccountWorldBosses).toHaveBeenCalledTimes(1)
  })

  it('test_getDaily_force_refetches', async () => {
    const { service, getAccountWorldBosses } = buildService()

    await service.getDaily('a')
    await service.getDaily('a', { force: true })

    expect(getAccountWorldBosses).toHaveBeenCalledTimes(2)
  })

  it('test_getDaily_afterDailyReset_refetchesEvenWithinTtl', async () => {
    let now = new Date('2026-11-30T23:58:00.000Z')
    const { service, getAccountWorldBosses } = buildService(() => now)

    await service.getDaily('a')
    now = new Date(now.getTime() + 3 * MINUTE_MS)
    await service.getDaily('a')

    expect(getAccountWorldBosses).toHaveBeenCalledTimes(2)
  })

  it('test_getLootedIdsOrEmpty_apiError_returnsEmptySet', async () => {
    const { service, getAccountWorldBosses } = buildService()
    getAccountWorldBosses.mockRejectedValueOnce(new Error('unreachable'))

    await expect(service.getLootedIdsOrEmpty('a')).resolves.toEqual(new Set())
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getAccountWorldBosses } = buildService()

    await service.getDaily('a')
    service.clear('a')
    await service.getDaily('a')

    expect(getAccountWorldBosses).toHaveBeenCalledTimes(2)
  })
})
