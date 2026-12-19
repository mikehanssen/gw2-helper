import { useMemo, useState } from 'react'
import { AchievementRow } from '@renderer/components/achievements/achievement-row.tsx'
import { ALMOST_DONE_LIMIT, DEFAULT_ALMOST_DONE_FILTERS, almostDoneAchievements } from '@shared/achievements.ts'
import type { AchievementProgressEntry, AlmostDoneFilters, CatalogIndex } from '@shared/achievements.ts'

const ALL_GROUPS = 'all'

type FlagFilter = Exclude<keyof AlmostDoneFilters, 'groupId'>

const FLAG_FILTERS: readonly { key: FlagFilter; label: string }[] = [
  { key: 'givesAp', label: 'Gives AP' },
  { key: 'hasItemReward', label: 'Has item reward' },
  { key: 'hideRepeatable', label: 'Hide repeatable and daily' }
]

interface AlmostDoneListProps {
  index: CatalogIndex
  progressById: ReadonlyMap<number, AchievementProgressEntry>
  hasProgress: boolean
}

/** Started achievements across every category, closest to completion first. */
export function AlmostDoneList({ index, progressById, hasProgress }: Readonly<AlmostDoneListProps>) {
  const [filters, setFilters] = useState<AlmostDoneFilters>(DEFAULT_ALMOST_DONE_FILTERS)
  const rows = useMemo(() => almostDoneAchievements(index, progressById, filters), [index, progressById, filters])

  return (
    <>
      <div className="almost-done-filters">
        {FLAG_FILTERS.map(({ key, label }) => (
          <label key={key} className="almost-done-filter">
            <input
              type="checkbox"
              checked={filters[key]}
              onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.checked }))}
            />
            {label}
          </label>
        ))}
        <label className="character-filter">
          <span className="small muted">Group</span>
          <select
            value={filters.groupId ?? ALL_GROUPS}
            onChange={(event) => {
              const groupId = event.target.value === ALL_GROUPS ? null : event.target.value
              setFilters((current) => ({ ...current, groupId }))
            }}
          >
            <option value={ALL_GROUPS}>Any</option>
            {index.groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!hasProgress ? (
        <p className="muted">Loading your progress…</p>
      ) : rows.length === 0 ? (
        <p className="muted">
          Nothing started matches these filters. Pick a category on the left to find achievements to start.
        </p>
      ) : (
        <>
          <p className="muted small">
            {rows.length >= ALMOST_DONE_LIMIT
              ? `The ${ALMOST_DONE_LIMIT} started achievements closest to completion.`
              : `${rows.length} started achievements, closest to completion first.`}
          </p>
          <ul className="achievement-list">
            {rows.map((row) => {
              const category = index.categoriesById.get(row.categoryId)
              return (
                <AchievementRow
                  key={row.achievement.id}
                  achievement={row.achievement}
                  entry={progressById.get(row.achievement.id)}
                  fallbackIcon={category?.icon ?? null}
                  categoryName={category?.name}
                  nextTierPoints={row.nextTierPoints}
                />
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}
