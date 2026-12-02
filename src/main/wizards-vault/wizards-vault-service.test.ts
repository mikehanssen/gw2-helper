import { describe, expect, it, vi } from 'vitest'
import { createWizardsVaultService } from '@main/wizards-vault/wizards-vault-service.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')

function rawObjective(id: number, current: number) {
  return { id, title: `Objective ${id}`, track: 'PvE', acclaim: 10, progress_current: current, progress_complete: 1, claimed: false }
}

function buildService(now: () => Date = () => START) {
  const getWizardsVaultDaily = vi.fn(async () => ({
    meta_progress_current: 1,
    meta_progress_complete: 4,
    meta_reward_astral: 20,
    meta_reward_claimed: false,
    objectives: [rawObjective(1, 1)]
  }))
  const getWizardsVaultWeekly = vi.fn(async () => ({ objectives: [rawObjective(2, 0)] }))
  const getWizardsVaultSpecial = vi.fn(async () => ({ objectives: [] }))
  const getApiKey = vi.fn(async () => VALID_API_KEY)
  const service = createWizardsVaultService({
    gw2Client: buildGw2Client({ getWizardsVaultDaily, getWizardsVaultWeekly, getWizardsVaultSpecial }),
    getApiKey,
    now
  })
  return { service, getWizardsVaultDaily, getApiKey }
}

describe('createWizardsVaultService', () => {
  it('test_getOverview_mapsApiShape', async () => {
    const { service, getWizardsVaultDaily } = buildService()

    const overview = await service.getOverview('a')

    expect(getWizardsVaultDaily).toHaveBeenCalledWith(VALID_API_KEY)
    expect(overview.fetchedAt).toBe(START.toISOString())
    expect(overview.daily).toEqual({
      meta: { progressCurrent: 1, progressComplete: 4, rewardAcclaim: 20, isClaimed: false },
      objectives: [
        { id: 1, title: 'Objective 1', track: 'PvE', acclaim: 10, progressCurrent: 1, progressComplete: 1, isClaimed: false }
      ]
    })
    expect(overview.special).toEqual({ meta: null, objectives: [] })
  })

  it('test_getOverview_withoutMetaFields_hasNullMeta', async () => {
    const { service } = buildService()

    await expect(service.getOverview('a')).resolves.toMatchObject({ weekly: { meta: null } })
  })

  it('test_getOverview_withinTtl_isCached', async () => {
    const { service, getWizardsVaultDaily } = buildService()

    await service.getOverview('a')
    await service.getOverview('a')

    expect(getWizardsVaultDaily).toHaveBeenCalledTimes(1)
  })

  it('test_getOverview_force_refetches', async () => {
    const { service, getWizardsVaultDaily } = buildService()

    await service.getOverview('a')
    await service.getOverview('a', { force: true })

    expect(getWizardsVaultDaily).toHaveBeenCalledTimes(2)
  })

  it('test_getOverview_afterTtl_refetches', async () => {
    let now = START
    const { service, getWizardsVaultDaily } = buildService(() => now)

    await service.getOverview('a')
    now = new Date(START.getTime() + 6 * 60 * 1000)
    await service.getOverview('a')

    expect(getWizardsVaultDaily).toHaveBeenCalledTimes(2)
  })

  it('test_getOverview_afterDailyReset_refetchesEvenWithinTtl', async () => {
    let now = new Date('2026-11-30T23:58:00.000Z')
    const { service, getWizardsVaultDaily } = buildService(() => now)

    await service.getOverview('a')
    now = new Date('2026-12-01T00:00:30.000Z')
    await service.getOverview('a')

    expect(getWizardsVaultDaily).toHaveBeenCalledTimes(2)
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getWizardsVaultDaily } = buildService()

    await service.getOverview('a')
    service.clear('a')
    await service.getOverview('a')

    expect(getWizardsVaultDaily).toHaveBeenCalledTimes(2)
  })

  it('test_getOverview_apiFailure_propagatesAndIsNotCached', async () => {
    const { service, getWizardsVaultDaily } = buildService()
    getWizardsVaultDaily.mockRejectedValueOnce(new Error('API down'))

    await expect(service.getOverview('a')).rejects.toThrow('API down')
    await expect(service.getOverview('a')).resolves.toMatchObject({ daily: { meta: { progressCurrent: 1 } } })
  })
})
