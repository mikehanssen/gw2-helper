import { useId, useState } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { formatClockTime, formatDate } from '@renderer/lib/format.ts'
import { formatFightDuration, formatFileSize } from '@renderer/lib/combat-format.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { normalizeSearchText } from '@shared/search-text.ts'
import type { CombatLogFile } from '@shared/combat-logs.ts'

interface CombatLogListProps {
  logs: readonly CombatLogFile[]
  isBusy: boolean
  onUpload: (paths: readonly string[]) => void
}

function displayBoss(log: CombatLogFile): string {
  return log.upload?.bossName ?? (log.bossFolder || 'Unknown encounter')
}

function OutcomeBadges({ log }: Readonly<{ log: CombatLogFile }>) {
  if (!log.upload) return null
  return (
    <>
      <span className={log.upload.isSuccess ? 'badge badge--done' : 'badge badge--warn'}>
        {log.upload.isSuccess ? 'Kill' : 'Wipe'}
      </span>
      {log.upload.isCm && <span className="badge badge--accent">CM</span>}
    </>
  )
}

function LogAction({ log, isBusy, onUpload }: Readonly<{ log: CombatLogFile; isBusy: boolean; onUpload: (paths: readonly string[]) => void }>) {
  const { navigate } = useNavigation()
  const { uploadStatus, upload } = log
  if (upload) {
    return (
      <button
        type="button"
        className="btn btn--secondary btn--small"
        onClick={() => navigate({ name: 'combat-logs', uploadId: upload.id })}
      >
        View report
      </button>
    )
  }
  if (uploadStatus.status === 'queued' || uploadStatus.status === 'uploading') {
    return <span className="badge">{uploadStatus.status === 'queued' ? 'Queued' : 'Uploading…'}</span>
  }
  return (
    <button type="button" className="btn btn--small" disabled={isBusy} onClick={() => onUpload([log.path])}>
      {uploadStatus.status === 'error' ? 'Retry' : 'Upload'}
    </button>
  )
}

export function CombatLogList({ logs, isBusy, onUpload }: Readonly<CombatLogListProps>) {
  const filterId = useId()
  const [filter, setFilter] = useState('')
  const normalized = normalizeSearchText(filter.trim())
  const visible = normalized === '' ? logs : logs.filter((log) => normalizeSearchText(displayBoss(log)).includes(normalized))
  const pending = visible.filter((log) => !log.upload && log.uploadStatus.status === 'idle')

  return (
    <div className="combat-log-list">
      <div className="combat-toolbar">
        <FilterField id={filterId} label="Filter by boss" value={filter} onChange={setFilter} />
        <button
          type="button"
          className="btn btn--secondary"
          disabled={isBusy || pending.length === 0}
          onClick={() => onUpload(pending.map((log) => log.path))}
        >
          Upload {pending.length > 0 ? `${pending.length} new` : 'all new'}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="muted">{logs.length === 0 ? 'No combat logs yet. Kill a boss with arcdps logging on.' : 'No logs match this filter.'}</p>
      ) : (
        <ul className="combat-log-rows">
          {visible.map((log) => {
            const recordedAt = new Date(log.recordedAt)
            return (
              <li key={log.path} className="card combat-log-row">
                <div className="combat-log-main">
                  <span className="combat-log-boss">{displayBoss(log)}</span>
                  <OutcomeBadges log={log} />
                </div>
                <span className="faint small">
                  {formatDate(recordedAt)} {formatClockTime(recordedAt)}
                </span>
                <span className="faint small combat-log-meta">
                  {log.upload ? formatFightDuration(log.upload.durationMs) : formatFileSize(log.sizeBytes)}
                </span>
                {log.uploadStatus.status === 'error' && (
                  <span className="error-text small combat-log-error">{log.uploadStatus.message}</span>
                )}
                <LogAction log={log} isBusy={isBusy} onUpload={onUpload} />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
