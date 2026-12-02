import { describe, expect, it, vi } from 'vitest'
import { createCharacterGameData, createIdLookup } from '@main/characters/game-data.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'

describe('createIdLookup', () => {
  it('test_lookup_repeatedIds_fetchesOnlyUnknownOnce', async () => {
    const fetchMany = vi.fn(async (ids: number[]) => ids.filter((id) => id !== 3).map((id) => ({ id })))
    const lookup = createIdLookup(fetchMany, (value: { id: number }) => value.id)

    await lookup([1, 2, 2])
    const result = await lookup([1, 3])

    expect(fetchMany.mock.calls).toEqual([[[1, 2]], [[3]]])
    expect([...result.keys()]).toEqual([1])
  })
})

describe('createCharacterGameData', () => {
  it('test_professions_withinTtl_servedFromCache', async () => {
    let now = new Date('2026-12-02T00:00:00Z')
    const getProfessions = vi.fn(async () => [])
    const gameData = createCharacterGameData({
      gw2Client: buildGw2Client({ getProfessions }),
      definitionsTtlMs: 1000,
      now: () => now
    })

    await gameData.professions()
    await gameData.professions()
    now = new Date(now.getTime() + 1001)
    await gameData.professions()

    expect(getProfessions).toHaveBeenCalledTimes(2)
  })

  it('test_professions_failedRequest_retriesNextCall', async () => {
    const getProfessions = vi.fn<() => Promise<never[]>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue([])
    const gameData = createCharacterGameData({ gw2Client: buildGw2Client({ getProfessions }) })

    await expect(gameData.professions()).rejects.toThrow('offline')
    await expect(gameData.professions()).resolves.toEqual([])
  })

  it('test_guilds_oneFails_returnsTheOthers', async () => {
    const gameData = createCharacterGameData({
      gw2Client: buildGw2Client({
        getGuild: async (id) => {
          if (id === 'bad') throw new Error('not found')
          return { id, name: 'Test Guild', tag: 'TEST' }
        }
      })
    })

    const guilds = await gameData.guilds(['good', 'bad'])

    expect([...guilds.keys()]).toEqual(['good'])
  })
})
