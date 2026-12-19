import { describe, expect, it, vi } from 'vitest'
import { createTtlCache, createTtlValue } from '@main/cache/ttl-cache.ts'

function clock(start: string) {
  let current = new Date(start)
  return {
    now: () => current,
    advance: (ms: number) => {
      current = new Date(current.getTime() + ms)
    }
  }
}

describe('createTtlCache', () => {
  it('test_getOrLoad_withinTtl_returnsCachedValue', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, number>({ ttlMs: 1_000, now: time.now })
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)

    expect(await cache.getOrLoad('a', load)).toBe(1)
    time.advance(999)
    expect(await cache.getOrLoad('a', load)).toBe(1)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('test_getOrLoad_afterTtl_reloads', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, number>({ ttlMs: 1_000, now: time.now })
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)

    await cache.getOrLoad('a', load)
    time.advance(1_000)
    expect(await cache.getOrLoad('a', load)).toBe(2)
  })

  it('test_getOrLoad_withForce_bypassesCache', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, number>({ ttlMs: 1_000, now: time.now })
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)

    await cache.getOrLoad('a', load)
    expect(await cache.getOrLoad('a', load, { force: true })).toBe(2)
  })

  it('test_getOrLoad_pastNotAfter_reloadsBeforeTtl', async () => {
    const time = clock('2026-01-01T23:59:00Z')
    const cache = createTtlCache<string, number>({
      ttlMs: 60 * 60 * 1000,
      now: time.now,
      notAfter: () => new Date('2026-01-02T00:00:00Z')
    })
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)

    await cache.getOrLoad('a', load)
    time.advance(60 * 1000)
    expect(await cache.getOrLoad('a', load)).toBe(2)
  })

  it('test_getOrLoad_whenLoadFails_doesNotCacheAndRetries', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, number>({ ttlMs: 1_000, now: time.now })
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(2)

    await expect(cache.getOrLoad('a', load)).rejects.toThrow('offline')
    expect(await cache.getOrLoad('a', load)).toBe(2)
  })

  it('test_delete_dropsEntry', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, number>({ ttlMs: 1_000, now: time.now })
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)

    await cache.getOrLoad('a', load)
    cache.delete('a')
    expect(await cache.getOrLoad('a', load)).toBe(2)
  })

  it('test_getOrLoad_keysAreIndependent', async () => {
    const time = clock('2026-01-01T00:00:00Z')
    const cache = createTtlCache<string, string>({ ttlMs: 1_000, now: time.now })

    await cache.getOrLoad('a', async () => 'A')
    expect(await cache.getOrLoad('b', async () => 'B')).toBe('B')
    expect(await cache.getOrLoad('a', async () => 'other')).toBe('A')
  })
})

describe('createTtlValue', () => {
  it('caches_one_value_until_it_expires_or_is_forced', async () => {
    let clock = 0
    const value = createTtlValue<number>({ ttlMs: 10, now: () => new Date(clock) })
    let loads = 0
    const load = async () => ++loads

    expect(await value.getOrLoad(load)).toBe(1)
    expect(await value.getOrLoad(load)).toBe(1)
    expect(await value.getOrLoad(load, { force: true })).toBe(2)
    clock = 20
    expect(await value.getOrLoad(load)).toBe(3)
  })
})
