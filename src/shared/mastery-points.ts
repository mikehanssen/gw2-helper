import { matchesQueryWords, toQueryWords } from '@shared/search-text.ts'
import { matchesUnlockStatus } from '@shared/collections.ts'
import type { UnlockStatusFilter } from '@shared/collections.ts'

/** API region keys (achievement Mastery rewards and `/account/mastery/points`) in release order. */
export const MASTERY_REGIONS: readonly { id: string; name: string }[] = [
  { id: 'Tyria', name: 'Central Tyria' },
  { id: 'Maguuma', name: 'Heart of Thorns' },
  { id: 'Desert', name: 'Path of Fire' },
  { id: 'Tundra', name: 'Icebrood Saga' },
  { id: 'Jade', name: 'End of Dragons' },
  { id: 'Sky', name: 'Secrets of the Obscure' },
  { id: 'Wild', name: 'Janthir Wilds' },
  { id: 'Magic', name: 'Visions of Eternity' }
]

/** An achievement that awards the point; a few points (personal story choices) have several. */
export interface MasteryPointSource {
  achievementId: number
  name: string
  /** First achievement category listing it; null when no category does. */
  categoryId: number | null
  categoryName: string
  requirement: string
  isDone: boolean
}

export interface MasteryPoint {
  /** Mastery point ID as used by `/account/mastery/points`, not an achievement ID. */
  masteryId: number
  isUnlocked: boolean
  sources: MasteryPointSource[]
}

export interface MasteryRegion {
  /** API region key, e.g. `Maguuma`. */
  id: string
  name: string
  /** Points the account earned in this region according to the API. */
  earned: number
  spent: number
  points: MasteryPoint[]
}

export interface MasteryPointsOverview {
  fetchedAt: string
  /** True when the achievement catalog could not be refreshed and a cached copy was used. */
  isCatalogStale: boolean
  regions: MasteryRegion[]
}

export type MasteryStatusFilter = UnlockStatusFilter

export interface MasteryPointFilter {
  query: string
  status: MasteryStatusFilter
}

export interface MasteryPointGroup {
  /** Achievement category of the group's first source; null when no category lists it. */
  categoryId: number | null
  categoryName: string
  points: MasteryPoint[]
}

export function masteryRegionName(regionId: string): string {
  return MASTERY_REGIONS.find((region) => region.id === regionId)?.name ?? regionId
}

/** Known regions in release order, then any region the app doesn't know yet alphabetically. */
export function compareMasteryRegions(a: string, b: string): number {
  const rank = (id: string) => {
    const index = MASTERY_REGIONS.findIndex((region) => region.id === id)
    return index === -1 ? MASTERY_REGIONS.length : index
  }
  return rank(a) - rank(b) || a.localeCompare(b)
}

function matchesStatus(point: Readonly<MasteryPoint>, status: MasteryStatusFilter): boolean {
  return matchesUnlockStatus(point.isUnlocked, status)
}

function searchText(point: Readonly<MasteryPoint>): string {
  return point.sources.map((source) => `${source.name} ${source.categoryName}`).join(' ')
}

/** Every query word must appear in a source's name or category. */
export function filterMasteryPoints(points: readonly MasteryPoint[], filter: Readonly<MasteryPointFilter>): MasteryPoint[] {
  const words = toQueryWords(filter.query)
  return points.filter((point) => matchesStatus(point, filter.status) && matchesQueryWords(searchText(point), words))
}

/** Groups by the first source's category, keeping the order in which categories first appear. */
export function groupMasteryPoints(points: readonly MasteryPoint[]): MasteryPointGroup[] {
  const groups = new Map<string, MasteryPointGroup>()
  for (const point of points) {
    const source = point.sources[0]
    const categoryName = source?.categoryName ?? ''
    const group = groups.get(categoryName)
    groups.set(categoryName, {
      categoryId: group?.categoryId ?? source?.categoryId ?? null,
      categoryName,
      points: [...(group?.points ?? []), point]
    })
  }
  return [...groups.values()]
}

export function unlockedCount(points: readonly MasteryPoint[]): number {
  return points.filter((point) => point.isUnlocked).length
}
