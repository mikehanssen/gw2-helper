import { TRINKET_IDS } from '@shared/legendary/tracker-types.ts'
import type { TrinketId } from '@shared/legendary/tracker-types.ts'

const STARRED_TRINKETS_STORAGE_KEY = 'gw-helper.starred-trinkets'
export const DEFAULT_STARRED_TRINKETS: readonly TrinketId[] = []

function isTrinketId(value: unknown): value is TrinketId {
  return typeof value === 'string' && (TRINKET_IDS as readonly string[]).includes(value)
}

/** Drops unknown or duplicate IDs and returns them in `TRINKET_IDS` order, which is also the sidebar order. */
export function parseStarredTrinkets(raw: string | null): readonly TrinketId[] {
  if (raw === null) return DEFAULT_STARRED_TRINKETS
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return DEFAULT_STARRED_TRINKETS
    const starred = new Set(parsed.filter(isTrinketId))
    return TRINKET_IDS.filter((id) => starred.has(id))
  } catch {
    return DEFAULT_STARRED_TRINKETS
  }
}

export function withStarred(starred: readonly TrinketId[], trinketId: TrinketId, isStarred: boolean): readonly TrinketId[] {
  const next = new Set(starred)
  if (isStarred) next.add(trinketId)
  else next.delete(trinketId)
  return TRINKET_IDS.filter((id) => next.has(id))
}

export function readStoredStarredTrinkets(): readonly TrinketId[] {
  try {
    return parseStarredTrinkets(window.localStorage.getItem(STARRED_TRINKETS_STORAGE_KEY))
  } catch {
    return DEFAULT_STARRED_TRINKETS
  }
}

export function storeStarredTrinkets(starred: readonly TrinketId[]): void {
  try {
    window.localStorage.setItem(STARRED_TRINKETS_STORAGE_KEY, JSON.stringify(starred))
  } catch {
    // The stars still apply for this session; they only reset on next launch.
  }
}
