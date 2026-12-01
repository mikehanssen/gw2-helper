import { useState } from 'react'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { nextDailyReset, nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import type { StepStatus } from '@shared/legendary/evaluate.ts'
import { isObjectiveComplete, summarizePeriod } from '@shared/wizards-vault.ts'
import type { WizardsVaultObjective, WizardsVaultPeriod, WizardsVaultPeriodId } from '@shared/wizards-vault.ts'

/** Special objectives can run into the dozens; the rest stay behind "Show all". */
const COLLAPSED_LIMIT = 6

const TITLES: Readonly<Record<WizardsVaultPeriodId, string>> = {
  daily: 'Daily',
  weekly: 'Weekly',
  special: 'Special'
}

const NEXT_RESET: Readonly<Record<WizardsVaultPeriodId, ((now: Date) => Date) | null>> = {
  daily: nextDailyReset,
  weekly: nextWeeklyReset,
  // Special objectives rotate with the season, which the API doesn't expose.
  special: null
}

function objectiveStatus(objective: Readonly<WizardsVaultObjective>): StepStatus {
  if (isObjectiveComplete(objective)) return 'done'
  return objective.progressCurrent > 0 ? 'in-progress' : 'todo'
}

/** Open objectives first; the sort is stable, so the game's order is kept within each group. */
function byOpenFirst(a: WizardsVaultObjective, b: WizardsVaultObjective): number {
  return Number(isObjectiveComplete(a)) - Number(isObjectiveComplete(b))
}

function ObjectiveRow({ objective }: Readonly<{ objective: WizardsVaultObjective }>) {
  const isDone = isObjectiveComplete(objective)
  return (
    <li className={isDone ? 'wv-objective wv-objective--done' : 'wv-objective'}>
      <StatusCircle status={objectiveStatus(objective)} />
      <div className="wv-objective-text">
        <span className="wv-objective-title">{objective.title}</span>
        <span className="faint small">
          <span className="badge">{objective.track}</span> {objective.progressCurrent.toLocaleString()} /{' '}
          {objective.progressComplete.toLocaleString()}
          {objective.isClaimed && ' · claimed'}
        </span>
      </div>
      <span className="wv-objective-acclaim">{objective.acclaim}</span>
    </li>
  )
}

interface WizardsVaultCardProps {
  periodId: WizardsVaultPeriodId
  period: WizardsVaultPeriod | null
  now: Date
}

export function WizardsVaultCard({ periodId, period, now }: Readonly<WizardsVaultCardProps>) {
  const [isExpanded, setIsExpanded] = useState(false)
  const title = TITLES[periodId]
  const nextReset = NEXT_RESET[periodId]

  if (!period) {
    return (
      <div className="card wv-card" aria-busy="true">
        <div className="wv-card-head">
          <h3 className="wv-card-title">{title}</h3>
        </div>
        <Skeleton count={4} height={36} />
      </div>
    )
  }

  const summary = summarizePeriod(period)
  const objectives = [...period.objectives].sort(byOpenFirst)
  const shown = isExpanded ? objectives : objectives.slice(0, COLLAPSED_LIMIT)
  const { meta } = period

  return (
    <div className="card wv-card">
      <div className="wv-card-head">
        <h3 className="wv-card-title">{title}</h3>
        {nextReset && <span className="faint small">Resets in {countdown(nextReset(now), now)}</span>}
      </div>

      <div className="wv-card-summary">
        <span>
          {summary.completed} / {summary.total} done
        </span>
        <span className="wv-acclaim">
          {summary.acclaimEarned.toLocaleString()} / {summary.acclaimAvailable.toLocaleString()} acclaim
        </span>
      </div>

      {meta && (
        <div className="wv-meta">
          <ProgressBar
            value={meta.progressCurrent}
            max={meta.progressComplete}
            variant="gold"
            label={`${title} meta reward progress`}
          />
          <span className="small">
            {meta.isClaimed ? (
              <span className="badge badge--done">Meta claimed</span>
            ) : (
              <>
                Meta {meta.progressCurrent} / {meta.progressComplete} · +{meta.rewardAcclaim}
              </>
            )}
          </span>
        </div>
      )}

      {objectives.length === 0 ? (
        <p className="muted small">No objectives right now.</p>
      ) : (
        <ul className="wv-objectives">
          {shown.map((objective) => (
            <ObjectiveRow key={objective.id} objective={objective} />
          ))}
        </ul>
      )}

      {objectives.length > COLLAPSED_LIMIT && (
        <button type="button" className="link-button wv-toggle" onClick={() => setIsExpanded((value) => !value)}>
          {isExpanded ? 'Show less' : `Show all ${objectives.length}`}
        </button>
      )}
    </div>
  )
}
