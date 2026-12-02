import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import type { WeeklyRaidsState } from '@renderer/components/dashboard/use-weekly-raids.ts'
import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import { countRaidBosses } from '@shared/raids.ts'
import type { WeeklyRaids } from '@shared/raids.ts'

type RaidEncounter = WeeklyRaids['wings'][number]['encounters'][number]

function encounterClassName(encounter: Readonly<RaidEncounter>): string {
  if (encounter.isDone) return 'chip chip--done'
  return encounter.isBoss ? 'chip' : 'chip chip--muted'
}

function WeeklyRaidsCard({ weekly, now }: Readonly<{ weekly: WeeklyRaids; now: Date }>) {
  const { done, total } = countRaidBosses(weekly.wings)

  return (
    <div className="card raids-card">
      <div className="raids-card-head">
        <span className="raids-count">
          {done} / {total} bosses cleared
        </span>
        <span className="faint small">Resets in {countdown(nextWeeklyReset(now), now)}</span>
      </div>

      {weekly.wings.length > 0 ? (
        <ul className="raids-wings">
          {weekly.wings.map((wing) => (
            <li key={wing.id} className="raids-wing">
              <span className="raids-wing-name">
                <span className="faint small">W{wing.number}</span> {wing.name}
              </span>
              <ul className="raids-encounters">
                {wing.encounters.map((encounter) => (
                  <li key={encounter.id} className={encounterClassName(encounter)}>
                    {encounter.name}
                    <span className="visually-hidden">
                      {encounter.isBoss ? '' : ', checkpoint'}
                      {encounter.isDone ? ', cleared' : ', not cleared'}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">The API lists no raids right now.</p>
      )}
    </div>
  )
}

export function WeeklyRaidsSection({ state }: Readonly<{ state: WeeklyRaidsState }>) {
  const { data: weekly, isLoading, error, refresh } = state
  const now = useNow()

  return (
    <section aria-labelledby="weekly-raids-title">
      <ResourceSectionHead
        titleId="weekly-raids-title"
        title="Weekly raids"
        fetchedAt={weekly?.fetchedAt ?? null}
        isLoading={isLoading}
        onRefresh={refresh}
        now={now}
      />
      <LoadError subject="the weekly raid clears" error={error} className="resource-error" />
      {weekly ? (
        <WeeklyRaidsCard weekly={weekly} now={now} />
      ) : (
        !error && (
          <div className="card raids-card" aria-busy="true">
            <Skeleton count={4} height={32} />
          </div>
        )
      )}
    </section>
  )
}
