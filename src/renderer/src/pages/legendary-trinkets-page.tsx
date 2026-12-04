import { Star } from 'lucide-react'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useStarredTrinkets } from '@renderer/navigation/starred-trinkets-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { isGoalOwned } from '@shared/legendary/evaluate.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'
import type { LegendaryTrinket } from '@shared/legendary/tracker-types.ts'

function StarButton({ trinket }: Readonly<{ trinket: LegendaryTrinket }>) {
  const { isStarred, setStarred } = useStarredTrinkets()
  const isActive = isStarred(trinket.id)
  return (
    <button
      type="button"
      className={isActive ? 'icon-button track-button track-button--active' : 'icon-button track-button'}
      aria-pressed={isActive}
      aria-label={`Star ${trinket.title}`}
      title={isActive ? 'Remove from the sidebar' : 'Show in the sidebar'}
      onClick={() => setStarred(trinket.id, !isActive)}
    >
      <Star size={16} strokeWidth={2} fill={isActive ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}

function TrinketCard({ trinket }: Readonly<{ trinket: LegendaryTrinket }>) {
  const { navigate } = useNavigation()
  const { goals } = useSync()
  const { context, progress } = goals[trinket.id]
  const isOwned = isGoalOwned(context.goal, context.weight, context.snapshot)

  return (
    <li className="card trinket-card">
      <div className="trinket-card-head">
        <button
          type="button"
          className="trinket-card-title"
          onClick={() => navigate({ name: 'goal', goalId: trinket.id })}
        >
          {trinket.title}
        </button>
        <StarButton trinket={trinket} />
      </div>
      <p className="muted small trinket-card-summary">{trinket.description}</p>
      <div className="trinket-card-chips">
        <span className="chip chip--muted">{trinket.expansion}</span>
        {isOwned && <span className="badge badge--done">In armory</span>}
      </div>
      <div className="trinket-card-progress">
        <ProgressBar
          value={isOwned ? 1 : progress.percentage}
          max={isOwned ? 1 : 100}
          variant={isOwned ? 'gold' : 'accent'}
          label={`${trinket.title} progress`}
        />
        <span className="faint small">{isOwned ? 'Done' : `${progress.percentage}%`}</span>
      </div>
    </li>
  )
}

export function LegendaryTrinketsPage() {
  const { starred } = useStarredTrinkets()
  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Legendary trinkets</h1>
          <p className="muted">
            {LEGENDARY_TRINKETS.length} trinkets · {starred.length} starred. Star a trinket to pin it in the sidebar.
          </p>
        </div>
      </header>
      <ul className="trinket-grid">
        {LEGENDARY_TRINKETS.map((trinket) => (
          <TrinketCard key={trinket.id} trinket={trinket} />
        ))}
      </ul>
    </div>
  )
}
