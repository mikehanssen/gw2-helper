type ItemOf<G, K extends keyof G> = G[K] extends readonly (infer I)[] ? I : never

/** Filters each group's `key` list and drops groups left empty. */
export function filterGroups<G, K extends keyof G>(
  groups: readonly G[],
  key: K,
  keep: (item: ItemOf<G, K>) => boolean
): G[] {
  return groups
    .map((group) => ({ ...group, [key]: (group[key] as readonly ItemOf<G, K>[]).filter(keep) }) as G)
    .filter((group) => (group[key] as readonly unknown[]).length > 0)
}

/** The unlocked/not-unlocked filter shared by list pages; "missing" and "locked" mean the same thing. */
export type UnlockStatusFilter = 'all' | 'unlocked' | 'missing'

export function matchesUnlockStatus(isUnlocked: boolean, status: UnlockStatusFilter | 'locked'): boolean {
  if (status === 'unlocked') return isUnlocked
  if (status === 'missing' || status === 'locked') return !isUnlocked
  return true
}

/** Splits `values` into consecutive slices of at most `size`. */
export function chunk<T>(values: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(values.length / size) }, (_, index) => values.slice(index * size, (index + 1) * size))
}
