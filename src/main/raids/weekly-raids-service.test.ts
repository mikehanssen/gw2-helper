import { describe, expect, it, vi } from 'vitest'
import { createWeeklyRaidsService } from '@main/raids/weekly-raids-service.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const START = new Date('2026-11-30T12:00:00.000Z')
const MINUTE_MS = 60 * 1000

function buildService(now: () => Date = () => START) {
  const getRaids = vi.fn(async () => [
    {
      id: 'forsaken_thicket',
      wings: [
        {
          id: 'spirit_vale',
          events: [
            { id: 'vale_guardian', type: 'Boss' },
            { id: 'gorseval', type: 'Boss' }
          ]
        }
      ]
    }
  ])
  const getAccountRaids = vi.fn(async () => ['vale_guardian'])
  const service = createWeeklyRaidsService({
    gw2Client: buildGw2Client({ getRaids, getAccountRaids }),
    getApiKey: async () => VALID_API_KEY,
    now
  })
  return { service, getRaids, getAccountRaids }
}

describe('createWeeklyRaidsService', () => {
  it('test_getWeekly_marksClearedFromAccountRaids', async () => {
    const { service, getAccountRaids } = buildService()

    const weekly = await service.getWeekly('a')

    expect(getAccountRaids).toHaveBeenCalledWith(VALID_API_KEY)
    expect(weekly.fetchedAt).toBe(START.toISOString())
    expect(weekly.wings).toEqual([
      {
        id: 'spirit_vale',
        name: 'Spirit Vale',
        number: 1,
        encounters: [
          { id: 'vale_guardian', name: 'Vale Guardian', isBoss: true, isDone: true },
          { id: 'gorseval', name: 'Gorseval', isBoss: true, isDone: false }
        ]
      }
    ])
  })

  it('test_getWeekly_withinTtl_isCached', async () => {
    const { service, getAccountRaids } = buildService()

    await service.getWeekly('a')
    await service.getWeekly('a')

    expect(getAccountRaids).toHaveBeenCalledTimes(1)
  })

  it('test_getWeekly_force_refetchesProgressButNotDefinitions', async () => {
    const { service, getAccountRaids, getRaids } = buildService()

    await service.getWeekly('a')
    await service.getWeekly('a', { force: true })

    expect(getAccountRaids).toHaveBeenCalledTimes(2)
    expect(getRaids).toHaveBeenCalledTimes(1)
  })

  it('test_getWeekly_otherAccount_reusesDefinitions', async () => {
    const { service, getRaids, getAccountRaids } = buildService()

    await service.getWeekly('a')
    await service.getWeekly('b')

    expect(getRaids).toHaveBeenCalledTimes(1)
    expect(getAccountRaids).toHaveBeenCalledTimes(2)
  })

  it('test_getWeekly_afterWeeklyReset_refetchesProgressEvenWithinTtl', async () => {
    let now = new Date('2026-11-30T07:28:00.000Z')
    const { service, getAccountRaids } = buildService(() => now)

    await service.getWeekly('a')
    now = new Date(now.getTime() + 3 * MINUTE_MS)
    await service.getWeekly('a')

    expect(getAccountRaids).toHaveBeenCalledTimes(2)
  })

  it('test_getWeekly_apiError_isNotCached', async () => {
    const { service, getAccountRaids } = buildService()
    getAccountRaids.mockRejectedValueOnce(new Error('Invalid access token'))

    await expect(service.getWeekly('a')).rejects.toThrow('Invalid access token')
    await service.getWeekly('a')

    expect(getAccountRaids).toHaveBeenCalledTimes(2)
  })

  it('test_clear_dropsAccountCache', async () => {
    const { service, getAccountRaids } = buildService()

    await service.getWeekly('a')
    service.clear('a')
    await service.getWeekly('a')

    expect(getAccountRaids).toHaveBeenCalledTimes(2)
  })
})
