import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import type { DailyFractalsState } from '@renderer/components/dashboard/use-daily-fractals.ts'
import { FRACTAL_TIERS, countDailyFractals } from '@shared/fractals.ts'
import type { DailyFractals } from '@shared/fractals.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'

function DailyFractalsCard({ daily, now }: Readonly<{ daily: DailyFractals; now: Date }>) {
  const { done, total } = countDailyFractals(daily)

  return (
    <div className="card fractals-card">
      <div className="fractals-card-head">
        <span className="fractals-count">
          {done} / {total} done
        </span>
        <span className="faint small">Resets in {countdown(nextDailyReset(now), now)}</span>
      </div>

      {daily.recommended.length > 0 && (
        <div className="fractals-recommended">
          <span className="faint small">Recommended</span>
          <ul className="fractals-chips">
            {daily.recommended.map((entry) => (
              <li key={entry.achievementId} className={entry.isDone ? 'chip chip--done' : 'chip'}>
                Scale {entry.scale}
                {entry.name && ` · ${entry.name}`}
                <span className="visually-hidden">{entry.isDone ? ', done' : ', not done'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {daily.fractals.length > 0 && (
        <table className="fractals-table">
          <thead>
            <tr>
              <th scope="col" className="faint small">
                Fractal
              </th>
              {FRACTAL_TIERS.map((tier) => (
                <th key={tier} scope="col" className="faint small">
                  T{tier}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {daily.fractals.map((fractal) => (
              <tr key={fractal.name}>
                <th scope="row">{fractal.name}</th>
                {FRACTAL_TIERS.map((tier) => {
                  const entry = fractal.tiers.find((candidate) => candidate.tier === tier)
                  return (
                    <td key={tier}>
                      {entry ? <StatusCircle status={entry.isDone ? 'done' : 'todo'} /> : <span className="faint">—</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {daily.other.length > 0 && (
        <ul className="fractals-other">
          {daily.other.map((entry) => (
            <li key={entry.achievementId}>
              <StatusCircle status={entry.isDone ? 'done' : 'todo'} />
              {entry.name}
            </li>
          ))}
        </ul>
      )}

      {total === 0 && <p className="muted small">The API lists no daily fractals right now.</p>}
    </div>
  )
}

export function DailyFractalsSection({ state }: Readonly<{ state: DailyFractalsState }>) {
  const { data: daily, isLoading, error, refresh } = state
  const now = useNow()

  return (
    <section aria-labelledby="daily-fractals-title">
      <ResourceSectionHead
        titleId="daily-fractals-title"
        title="Daily fractals"
        fetchedAt={daily?.fetchedAt ?? null}
        isLoading={isLoading}
        onRefresh={refresh}
        now={now}
      />
      <LoadError subject="the daily fractals" error={error} className="resource-error" />
      {daily ? (
        <DailyFractalsCard daily={daily} now={now} />
      ) : (
        !error && (
          <div className="card fractals-card" aria-busy="true">
            <Skeleton count={4} height={32} />
          </div>
        )
      )}
    </section>
  )
}
