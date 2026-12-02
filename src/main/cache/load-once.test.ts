import { describe, expect, it, vi } from 'vitest'
import { loadOnce } from '@main/cache/load-once.ts'

describe('loadOnce', () => {
  it('test_loadOnce_repeatedCalls_loadsOnce', async () => {
    const load = vi.fn().mockResolvedValue('catalog')
    const get = loadOnce(load)

    expect(await Promise.all([get(), get()])).toEqual(['catalog', 'catalog'])
    expect(await get()).toBe('catalog')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('test_loadOnce_afterFailure_retries', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('catalog')
    const get = loadOnce(load)

    await expect(get()).rejects.toThrow('offline')
    expect(await get()).toBe('catalog')
    expect(load).toHaveBeenCalledTimes(2)
  })
})
