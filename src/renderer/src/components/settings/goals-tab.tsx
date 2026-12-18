import { useGoalVisibility } from '@renderer/navigation/goal-visibility-context.tsx'
import type { GoalKind } from '@renderer/navigation/goal-visibility.ts'

const GOAL_KIND_OPTIONS: readonly { kind: GoalKind; label: string }[] = [
  { kind: 'armor', label: 'Track legendary armor' },
  { kind: 'trinket', label: 'Track legendary trinkets' },
  { kind: 'mount', label: 'Track mounts' }
]

export function GoalsTab() {
  const { visibility, setKindVisible } = useGoalVisibility()
  return (
    <section aria-labelledby="goal-tracking" className="settings-section">
      <h2 id="goal-tracking" className="section-label">
        Goal tracking
      </h2>
      <div className="card card--padded goal-settings-card">
        {GOAL_KIND_OPTIONS.map(({ kind, label }) => (
          <label key={kind} className="update-settings-option">
            <input
              type="checkbox"
              checked={visibility[kind]}
              onChange={(event) => setKindVisible(kind, event.target.checked)}
            />
            {label}
          </label>
        ))}
        <p className="muted">Untracked goals are hidden from the menu and left out of the dashboard goal count.</p>
      </div>
    </section>
  )
}
