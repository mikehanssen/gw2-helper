import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Hourglass } from 'lucide-react'
import { categoryAchievements, summarizeAchievements } from '@shared/achievements.ts'
import type { AchievementProgressEntry, CatalogIndex, CategorySummary } from '@shared/achievements.ts'

interface AchievementGroupNavProps {
  index: CatalogIndex
  progressById: ReadonlyMap<number, AchievementProgressEntry>
  selectedCategoryId: number | null
  onSelect: (categoryId: number) => void
  isAlmostDoneSelected: boolean
  onSelectAlmostDone: () => void
}

function Counts({ summary }: Readonly<{ summary: CategorySummary }>) {
  return (
    <span className="achievement-nav-counts">
      <span>
        {summary.completed} / {summary.total}
      </span>
      <span className="achievement-nav-points">
        {summary.points.earned.toLocaleString()} / {summary.points.total.toLocaleString()} AP
      </span>
    </span>
  )
}

/** Groups collapse like the in-game panel; the group holding the selected category starts open. */
export function AchievementGroupNav({
  index,
  progressById,
  selectedCategoryId,
  onSelect,
  isAlmostDoneSelected,
  onSelectAlmostDone
}: Readonly<AchievementGroupNavProps>) {
  const [openOverrides, setOpenOverrides] = useState<Readonly<Record<string, boolean>>>({})
  const summaries = useMemo(() => {
    const byCategory = new Map<number, CategorySummary>()
    for (const categoryId of index.categoriesById.keys()) {
      byCategory.set(categoryId, summarizeAchievements(categoryAchievements(index, categoryId), progressById))
    }
    const byGroup = new Map(
      index.groups.map((group) => [
        group.id,
        summarizeAchievements(
          group.categoryIds.flatMap((categoryId) => categoryAchievements(index, categoryId)),
          progressById
        )
      ])
    )
    return { byCategory, byGroup }
  }, [index, progressById])

  return (
    <nav className="card achievement-nav" aria-label="Achievement categories">
      <div className="achievement-nav-group">
        <button
          type="button"
          className={
            isAlmostDoneSelected
              ? 'achievement-nav-group-head achievement-nav-category--active'
              : 'achievement-nav-group-head'
          }
          aria-current={isAlmostDoneSelected ? 'page' : undefined}
          onClick={onSelectAlmostDone}
        >
          <Hourglass size={16} aria-hidden="true" />
          <span className="achievement-nav-label">Almost done</span>
        </button>
      </div>
      {index.groups.map((group) => {
        const isOpen = openOverrides[group.id] ?? (selectedCategoryId !== null && group.categoryIds.includes(selectedCategoryId))
        const groupSummary = summaries.byGroup.get(group.id)
        return (
          <div key={group.id} className="achievement-nav-group">
            <button
              type="button"
              className="achievement-nav-group-head"
              aria-expanded={isOpen}
              onClick={() => setOpenOverrides((current) => ({ ...current, [group.id]: !isOpen }))}
            >
              {isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
              <span className="achievement-nav-label">{group.name}</span>
              {groupSummary && <Counts summary={groupSummary} />}
            </button>
            {isOpen &&
              group.categoryIds.map((categoryId) => {
                const category = index.categoriesById.get(categoryId)
                const summary = summaries.byCategory.get(categoryId)
                if (!category || !summary) return null
                const isSelected = categoryId === selectedCategoryId
                return (
                  <button
                    key={categoryId}
                    type="button"
                    className={isSelected ? 'achievement-nav-category achievement-nav-category--active' : 'achievement-nav-category'}
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => onSelect(categoryId)}
                  >
                    {category.icon && <img src={category.icon} alt="" width={24} height={24} loading="lazy" />}
                    <span className="achievement-nav-label">{category.name}</span>
                    <Counts summary={summary} />
                  </button>
                )
              })}
          </div>
        )
      })}
    </nav>
  )
}
