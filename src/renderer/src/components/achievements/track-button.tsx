import { Star } from 'lucide-react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { MAX_TRACKED_ACHIEVEMENTS } from '@shared/achievements.ts'

interface TrackButtonProps {
  achievementId: number
  achievementName: string
}

/** Toggles whether an achievement shows on Home and in the sidebar. */
export function TrackButton({ achievementId, achievementName }: Readonly<TrackButtonProps>) {
  const { tracked } = useAchievements()
  const isTracked = tracked.isTracked(achievementId)
  const isDisabled = !isTracked && !tracked.canTrackMore
  const title = isDisabled
    ? `You can track up to ${MAX_TRACKED_ACHIEVEMENTS} achievements`
    : isTracked
      ? 'Stop tracking'
      : 'Track on Home and in the sidebar'

  return (
    <button
      type="button"
      className={isTracked ? 'icon-button track-button track-button--active' : 'icon-button track-button'}
      aria-pressed={isTracked}
      aria-label={`Track ${achievementName}`}
      title={title}
      disabled={isDisabled}
      onClick={() => tracked.setTracked(achievementId, !isTracked)}
    >
      <Star size={16} strokeWidth={2} fill={isTracked ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}
