import { X } from 'lucide-react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { isAchievementDone, tierProgress } from '@shared/achievements.ts'
import type { Achievement, AchievementProgressEntry } from '@shared/achievements.ts'

interface TrackedCardProps {
  achievement: Achievement
  entry: AchievementProgressEntry | undefined
  categoryId: number | undefined
  categoryName: string
  icon: string | null
  onUntrack: () => void
}

function TrackedCard({ achievement, entry, categoryId, categoryName, icon, onUntrack }: Readonly<TrackedCardProps>) {
  const { navigate } = useNavigation()
  const tiers = tierProgress(achievement, entry)
  const isDone = isAchievementDone(entry)

  return (
    <div className={isDone ? 'card tracked-card tracked-card--done' : 'card tracked-card'}>
      <div className="tracked-card-head">
        {icon ? <img src={icon} alt="" width={32} height={32} loading="lazy" /> : <span className="achievement-icon" aria-hidden="true" />}
        <div className="tracked-card-text">
          <button
            type="button"
            className="tracked-card-title"
            onClick={() => navigate({ name: 'achievements', categoryId, achievementId: achievement.id })}
          >
            {achievement.name}
          </button>
          <span className="faint small">{categoryName}</span>
        </div>
        <button type="button" className="icon-button" aria-label={`Stop tracking ${achievement.name}`} title="Stop tracking" onClick={onUntrack}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <ProgressBar value={isDone ? 1 : tiers.current} max={isDone ? 1 : tiers.max} variant={isDone ? 'neutral' : 'accent'} label={`${achievement.name} progress`} />
      <div className="tracked-card-meta faint small">
        <span>{isDone ? 'Completed' : `${tiers.current.toLocaleString()} / ${tiers.max.toLocaleString()}`}</span>
        {!isDone && tiers.nextTier && <span>Next tier +{tiers.nextTier.points} AP</span>}
      </div>
    </div>
  )
}

/** Home widget for achievements tracked from the Achievements page. */
export function TrackedAchievementsSection() {
  const { index, progress, progressById, tracked, catalog } = useAchievements()
  const { navigate } = useNavigation()
  const now = useNow()

  return (
    <section aria-labelledby="tracked-achievements-title">
      <ResourceSectionHead
        titleId="tracked-achievements-title"
        title="Tracked achievements"
        fetchedAt={tracked.trackedIds.length > 0 ? (progress.data?.fetchedAt ?? null) : null}
        isLoading={progress.isLoading}
        onRefresh={progress.refresh}
        now={now}
      />
      {(catalog.error ?? progress.error ?? tracked.error) && (
        <p className="error-text resource-error" role="alert">
          Could not load tracked achievements: {catalog.error ?? progress.error ?? tracked.error}
        </p>
      )}
      {!tracked.isLoaded ? null : tracked.trackedIds.length === 0 ? (
        <p className="card card--padded muted">
          Nothing tracked yet.{' '}
          <button type="button" className="link-button" onClick={() => navigate({ name: 'achievements' })}>
            Browse achievements
          </button>{' '}
          and use the star to follow them here.
        </p>
      ) : !index ? (
        <div className="tracked-grid" aria-busy="true">
          <Skeleton count={tracked.trackedIds.length} height={110} />
        </div>
      ) : (
        <div className="tracked-grid">
          {tracked.trackedIds.map((id) => {
            const achievement = index.achievementsById.get(id)
            if (!achievement) return null
            const categoryId = index.categoryIdByAchievementId.get(id)
            const category = categoryId === undefined ? undefined : index.categoriesById.get(categoryId)
            return (
              <TrackedCard
                key={id}
                achievement={achievement}
                entry={progressById.get(id)}
                categoryId={categoryId}
                categoryName={category?.name ?? 'Achievement'}
                icon={achievement.icon ?? category?.icon ?? null}
                onUntrack={() => tracked.setTracked(id, false)}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}
