import { useWeeklyRaids } from '@renderer/components/dashboard/use-weekly-raids.ts'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { envoyRaidBossRows } from '@shared/legendary/envoy-raid-bosses.ts'
import type { EnvoyRaidBossRow, EnvoyRaidBossStatus } from '@shared/legendary/envoy-raid-bosses.ts'
import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import type { WeeklyRaids } from '@shared/raids.ts'

const STATUS_LABELS: Readonly<Record<EnvoyRaidBossStatus, string>> = {
  done: 'Done',
  'to-do': 'To do',
  'cleared-this-week': 'After reset',
  locked: 'Needs Envoy I'
}

const STATUS_BADGES: Readonly<Record<EnvoyRaidBossStatus, string>> = {
  done: 'badge badge--done',
  'to-do': 'badge badge--accent',
  'cleared-this-week': 'badge',
  locked: 'badge'
}

function clearedEncounterIds(weekly: WeeklyRaids | null): ReadonlySet<string> {
  const encounters = weekly?.wings.flatMap((wing) => wing.encounters) ?? []
  return new Set(encounters.filter((encounter) => encounter.isDone).map((encounter) => encounter.id))
}

function BossRow({ row }: Readonly<{ row: EnvoyRaidBossRow }>) {
  const { boss, status } = row
  return (
    <li className={status === 'done' ? 'envoy-boss envoy-boss--done' : 'envoy-boss'}>
      <div className="envoy-boss-head">
        <span className="envoy-boss-name">
          <span className="faint small">W{boss.wing}</span> {boss.name}
        </span>
        <span className={STATUS_BADGES[status]}>{STATUS_LABELS[status]}</span>
      </div>
      {status !== 'done' && <p className="muted small envoy-boss-objective">{boss.objective}</p>}
    </li>
  )
}

/** Which Envoy collection objectives each raid boss still holds, crossed with this week's kills. */
export function EnvoyRaidBossesCard() {
  const { activeAccount } = useSession()
  const { snapshot } = useSync()
  const raids = useWeeklyRaids(activeAccount?.id ?? '', activeAccount !== null)
  const now = useNow()

  const rows = snapshot ? envoyRaidBossRows(snapshot, clearedEncounterIds(raids.data)) : []
  const doneCount = rows.filter((row) => row.status === 'done').length

  return (
    <section className="card envoy-bosses-card" aria-labelledby="envoy-bosses-title">
      <div className="envoy-bosses-head">
        <h2 id="envoy-bosses-title" className="section-label">
          Raid boss objectives
        </h2>
        {snapshot && (
          <span className="muted small">
            {doneCount} / {rows.length} done
          </span>
        )}
      </div>
      {!snapshot ? (
        <p className="muted small">Needs a sync with the GW2 API.</p>
      ) : (
        <>
          <p className="faint small">
            One kill each, with the right item or buff active. Chest drops reset in {countdown(nextWeeklyReset(now), now)}.
            {raids.error && ' Weekly kills could not be loaded.'}
          </p>
          {raids.isLoading && !raids.data ? (
            <Skeleton count={4} height={28} />
          ) : (
            <ul className="envoy-bosses">
              {rows.map((row) => (
                <BossRow key={row.boss.encounterId} row={row} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
