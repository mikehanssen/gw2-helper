import { CombatLogList } from '@renderer/components/combat-logs/combat-log-list.tsx'
import { CombatReport } from '@renderer/components/combat-logs/combat-report.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { useIpcResource } from '@renderer/lib/use-ipc-resource.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import type { CombatLogSettings } from '@shared/combat-logs.ts'

const fetchLogs = () => window.gwHelper.combatLogs.list()
const subscribeToLogs = (listener: () => void) => window.gwHelper.combatLogs.onChanged(listener)

function CombatLogsView() {
  const { navigate } = useNavigation()
  const { data, isLoading, error, actionError, isBusy, reload, run } = useIpcResource(fetchLogs, subscribeToLogs)

  const setSetting = (patch: Partial<CombatLogSettings>) => void run(() => window.gwHelper.combatLogs.setSettings(patch))

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Combat logs</h1>
          <p className="muted">arcdps logs on this computer, with Elite Insights reports from dps.report.</p>
        </div>
        <RefreshButton isLoading={isLoading} onClick={reload} />
      </header>

      <LoadError subject="combat logs" error={error} hasData={data !== null} />
      {actionError && (
        <p className="error-text" role="alert">
          {actionError}
        </p>
      )}

      {!data ? (
        isLoading && <Skeleton count={6} height={52} />
      ) : data.logDir === null ? (
        <div className="card card--padded combat-empty">
          <p>GW Helper has not found your Guild Wars 2 folder or arcdps yet.</p>
          <button
            type="button"
            className="btn btn--primary btn--compact"
            onClick={() => navigate({ name: 'settings', tab: 'arcdps' })}
          >
            Set up arcdps
          </button>
        </div>
      ) : (
        <>
          <div className="card card--padded combat-settings">
            <span className="small faint combat-log-dir" title={data.logDir}>
              {data.logDir}
            </span>
            <label className="update-settings-option">
              <input
                type="checkbox"
                checked={data.settings.autoUpload}
                disabled={isBusy}
                onChange={(event) => setSetting({ autoUpload: event.target.checked })}
              />
              Upload new logs to dps.report automatically
            </label>
            <label className="update-settings-option">
              <input
                type="checkbox"
                checked={data.settings.anonymous}
                disabled={isBusy}
                onChange={(event) => setSetting({ anonymous: event.target.checked })}
              />
              Anonymize uploads (hide account and character names)
            </label>
            <p className="faint small">
              Uploaded reports are public to anyone with the link and include the names of everyone in the squad.
            </p>
          </div>
          {data.isTruncated && <p className="faint small">Showing the {data.logs.length} most recent logs.</p>}
          <CombatLogList
            logs={data.logs}
            isBusy={isBusy}
            onUpload={(paths) => void run(() => window.gwHelper.combatLogs.upload(paths))}
          />
        </>
      )}
    </div>
  )
}

export function CombatLogsPage({ uploadId }: Readonly<{ uploadId?: string }>) {
  return uploadId ? <CombatReport uploadId={uploadId} /> : <CombatLogsView />
}
