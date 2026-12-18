import { useState } from 'react'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { formatBoon, formatDps, formatFightDuration } from '@renderer/lib/combat-format.ts'
import { formatClockTime, formatDate } from '@renderer/lib/format.ts'
import { useIpcResource } from '@renderer/lib/use-ipc-resource.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { BOON_KEYS, BOON_LABELS } from '@shared/combat-logs.ts'
import type { EncounterPlayer, EncounterSummary } from '@shared/combat-logs.ts'

type View = 'damage' | 'boons'
type SortKey = 'targetDps' | 'allDps' | 'group'

const VIEW_OPTIONS: readonly { value: View; label: string }[] = [
  { value: 'damage', label: 'Damage' },
  { value: 'boons', label: 'Boons' }
]

const SORT_LABELS: Readonly<Record<SortKey, string>> = { targetDps: 'Target DPS', allDps: 'All DPS', group: 'Subgroup' }

function sortPlayers(players: readonly EncounterPlayer[], key: SortKey): EncounterPlayer[] {
  if (key === 'group') return [...players].sort((a, b) => a.group - b.group || b.targetDps - a.targetDps)
  return [...players].sort((a, b) => b[key] - a[key])
}

function PlayerCell({ player }: Readonly<{ player: EncounterPlayer }>) {
  return (
    <th scope="row" className="combat-player">
      <span>{player.name}</span>
      <span className="faint small">
        {player.profession} · {player.account}
      </span>
    </th>
  )
}

function DamageTable({ players }: Readonly<{ players: readonly EncounterPlayer[] }>) {
  const [sortKey, setSortKey] = useState<SortKey>('targetDps')
  const topDps = Math.max(1, ...players.map((player) => player.targetDps))
  const sortHeader = (key: SortKey) => (
    <th scope="col" aria-sort={sortKey === key ? 'descending' : 'none'} className="numeric">
      <button type="button" className="combat-sort" onClick={() => setSortKey(key)}>
        {SORT_LABELS[key]}
      </button>
    </th>
  )
  return (
    <table className="combat-table">
      <thead>
        <tr>
          <th scope="col">Player</th>
          {sortHeader('group')}
          {sortHeader('targetDps')}
          {sortHeader('allDps')}
          <th scope="col" className="numeric">Downs</th>
          <th scope="col" className="numeric">Deaths</th>
        </tr>
      </thead>
      <tbody>
        {sortPlayers(players, sortKey).map((player) => (
          <tr key={`${player.account}|${player.name}`}>
            <PlayerCell player={player} />
            <td className="numeric">{player.group}</td>
            <td className="numeric">
              <span className="combat-dps-bar" style={{ width: `${(player.targetDps / topDps) * 100}%` }} aria-hidden="true" />
              <span className="combat-dps-value">{formatDps(player.targetDps)}</span>
            </td>
            <td className="numeric">{formatDps(player.allDps)}</td>
            <td className="numeric">{player.downs}</td>
            <td className="numeric">{player.deaths}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function BoonTable({ players }: Readonly<{ players: readonly EncounterPlayer[] }>) {
  return (
    <table className="combat-table">
      <thead>
        <tr>
          <th scope="col">Player</th>
          {BOON_KEYS.map((key) => (
            <th key={key} scope="col" className="numeric">
              {BOON_LABELS[key]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sortPlayers(players, 'group').map((player) => (
          <tr key={`${player.account}|${player.name}`}>
            <PlayerCell player={player} />
            {BOON_KEYS.map((key) => (
              <td key={key} className="numeric">
                {formatBoon(key, player.boons[key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ReportView({ report }: Readonly<{ report: EncounterSummary }>) {
  const [view, setView] = useState<View>('damage')
  const startedAt = report.startedAt ? new Date(report.startedAt) : null
  return (
    <>
      <div className="combat-stats">
        <div className="card card--padded combat-stat">
          <span className="faint small">Result</span>
          <span className={report.isSuccess ? 'combat-stat-value combat-stat-value--kill' : 'combat-stat-value'}>
            {report.isSuccess ? 'Kill' : 'Wipe'}
          </span>
        </div>
        <div className="card card--padded combat-stat">
          <span className="faint small">Duration</span>
          <span className="combat-stat-value">{formatFightDuration(report.durationMs)}</span>
        </div>
        <div className="card card--padded combat-stat">
          <span className="faint small">Squad DPS</span>
          <span className="combat-stat-value">{formatDps(report.squadDps)}</span>
        </div>
        <div className="card card--padded combat-stat">
          <span className="faint small">Players</span>
          <span className="combat-stat-value">{report.players.length}</span>
        </div>
      </div>
      <div className="combat-toolbar">
        <SegmentedControl label="Report view" options={VIEW_OPTIONS} value={view} onChange={setView} size="small" />
        {startedAt && (
          <span className="faint small">
            {formatDate(startedAt)} {formatClockTime(startedAt)}
            {report.recordedBy ? ` · recorded by ${report.recordedBy}` : ''}
          </span>
        )}
      </div>
      <div className="card combat-table-wrap">
        {view === 'damage' ? <DamageTable players={report.players} /> : <BoonTable players={report.players} />}
      </div>
      {report.eliteInsightsVersion && (
        <p className="faint small">Elite Insights {report.eliteInsightsVersion} via dps.report</p>
      )}
    </>
  )
}

export function CombatReport({ uploadId }: Readonly<{ uploadId: string }>) {
  const { navigate } = useNavigation()
  // Keyed by uploadId in the parent, so this fetcher is fixed for the component's lifetime.
  const [fetchReport] = useState(() => () => window.gwHelper.combatLogs.getReport(uploadId))
  const { data: report, isLoading, error } = useIpcResource(fetchReport)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <button type="button" className="btn btn--small combat-back" onClick={() => navigate({ name: 'combat-logs' })}>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Combat logs
          </button>
          <h1 className="page-title">
            {report?.bossName ?? 'Combat report'} {report?.isCm && <span className="badge badge--accent">CM</span>}
          </h1>
        </div>
        {report && (
          <a href={report.permalink} target="_blank" rel="noreferrer" className="btn btn--secondary">
            <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
            Open on dps.report
          </a>
        )}
      </header>
      <LoadError subject="the report" error={error} hasData={report !== null} />
      {report ? <ReportView report={report} /> : isLoading ? <Skeleton count={6} height={44} /> : null}
    </div>
  )
}
