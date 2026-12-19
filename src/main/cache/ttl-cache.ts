export interface TtlCacheOptions {
  ttlMs: number
  now: () => Date
  /** Caps each entry's lifetime, e.g. at the next daily reset so stale progress is never served. */
  notAfter?: (now: Date) => Date
}

export interface TtlCache<K, V> {
  /** The cached value while fresh; otherwise (or with `force`) runs `load` and caches its result. Failures are not cached. */
  getOrLoad: (key: K, load: () => Promise<V>, options?: Readonly<{ force?: boolean }>) => Promise<V>
  delete: (key: K) => void
}

export function createTtlCache<K, V>({ ttlMs, now, notAfter }: Readonly<TtlCacheOptions>): TtlCache<K, V> {
  const entries = new Map<K, { value: V; expiresAt: number }>()

  function expiresAt(): number {
    const current = now()
    const byTtl = current.getTime() + ttlMs
    return notAfter ? Math.min(byTtl, notAfter(current).getTime()) : byTtl
  }

  return {
    getOrLoad: async (key, load, options = {}) => {
      const hit = entries.get(key)
      if (!options.force && hit && hit.expiresAt > now().getTime()) return hit.value
      const value = await load()
      entries.set(key, { value, expiresAt: expiresAt() })
      return value
    },
    delete: (key) => {
      entries.delete(key)
    }
  }
}

export interface TtlValue<V> {
  /** The cached value while fresh; otherwise (or with `force`) runs `load` and caches its result. Failures are not cached. */
  getOrLoad: (load: () => Promise<V>, options?: Readonly<{ force?: boolean }>) => Promise<V>
}

/** A single-value `TtlCache`, for data that is not keyed by account. */
export function createTtlValue<V>(options: Readonly<TtlCacheOptions>): TtlValue<V> {
  const cache = createTtlCache<'value', V>(options)
  return { getOrLoad: (load, loadOptions) => cache.getOrLoad('value', load, loadOptions) }
}
