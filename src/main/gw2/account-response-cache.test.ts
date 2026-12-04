import { describe, expect, it, vi } from 'vitest'
import { withAccountResponseCache } from '@main/gw2/account-response-cache.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import { VALID_API_KEY, buildGw2Account, buildTokenInfo } from '@main/test-fixtures.ts'

const OTHER_API_KEY = `${VALID_API_KEY.slice(0, -1)}0`

function buildClient(overrides: Partial<Gw2Client> = {}): Gw2Client {
  return {
    getCharacters: vi.fn().mockResolvedValue([]),
    getAccount: vi.fn().mockResolvedValue(buildGw2Account()),
    getTokenInfo: vi.fn().mockResolvedValue(buildTokenInfo()),
    ...overrides
  } as unknown as Gw2Client
}

function clock() {
  let current = 0
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms
    }
  }
}

describe('withAccountResponseCache', () => {
  it('test_getCharacters_concurrentCalls_shareOneRequest', async () => {
    const inner = buildClient()
    const client = withAccountResponseCache(inner)

    await Promise.all([client.getCharacters(VALID_API_KEY), client.getCharacters(VALID_API_KEY)])

    expect(inner.getCharacters).toHaveBeenCalledTimes(1)
  })

  it('test_getCharacters_withinTtl_reusesResponse', async () => {
    const time = clock()
    const inner = buildClient()
    const client = withAccountResponseCache(inner, { ttlMs: 1_000, now: time.now })

    await client.getCharacters(VALID_API_KEY)
    time.advance(999)
    await client.getCharacters(VALID_API_KEY)

    expect(inner.getCharacters).toHaveBeenCalledTimes(1)
  })

  it('test_getCharacters_afterTtl_refetches', async () => {
    const time = clock()
    const inner = buildClient()
    const client = withAccountResponseCache(inner, { ttlMs: 1_000, now: time.now })

    await client.getCharacters(VALID_API_KEY)
    time.advance(1_000)
    await client.getCharacters(VALID_API_KEY)

    expect(inner.getCharacters).toHaveBeenCalledTimes(2)
  })

  it('test_getCharacters_differentKeys_areCachedSeparately', async () => {
    const inner = buildClient()
    const client = withAccountResponseCache(inner)

    await client.getCharacters(VALID_API_KEY)
    await client.getCharacters(OTHER_API_KEY)

    expect(inner.getCharacters).toHaveBeenCalledTimes(2)
  })

  it('test_getCharacters_whenRequestFails_doesNotCacheAndRetries', async () => {
    const inner = buildClient({
      getCharacters: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([])
    })
    const client = withAccountResponseCache(inner)

    await expect(client.getCharacters(VALID_API_KEY)).rejects.toThrow('offline')
    await expect(client.getCharacters(VALID_API_KEY)).resolves.toEqual([])
    expect(inner.getCharacters).toHaveBeenCalledTimes(2)
  })

  it('test_getTokenInfo_isNeverCached', async () => {
    const inner = buildClient()
    const client = withAccountResponseCache(inner)

    await client.getTokenInfo(VALID_API_KEY)
    await client.getTokenInfo(VALID_API_KEY)

    expect(inner.getTokenInfo).toHaveBeenCalledTimes(2)
  })
})
