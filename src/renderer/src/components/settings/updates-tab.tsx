import { useUpdates } from '@renderer/updates/update-context.tsx'
import { updateStatusLabel } from '@renderer/updates/update-label.ts'
import { formatClockTime, formatDate } from '@renderer/lib/format.ts'
import type { UpdateState } from '@shared/updates.ts'

function lastCheckedLabel(lastCheckedAt: string | null): string | null {
  if (lastCheckedAt === null) return null
  const date = new Date(lastCheckedAt)
  return `Last checked ${formatDate(date)} at ${formatClockTime(date)}`
}

function UpdateAction({ state }: Readonly<{ state: UpdateState }>) {
  const { check, download, install } = useUpdates()
  if (state.status === 'ready') {
    return (
      <button type="button" className="btn btn--primary" onClick={() => void install()}>
        Restart to update
      </button>
    )
  }
  if (state.status === 'available') {
    return (
      <button type="button" className="btn btn--primary" onClick={() => void download()}>
        Download
      </button>
    )
  }
  const isBusy = state.status === 'checking' || state.status === 'downloading' || state.status === 'disabled'
  return (
    <button type="button" className="btn btn--secondary" onClick={() => void check()} disabled={isBusy}>
      Check for updates
    </button>
  )
}

export function UpdatesTab() {
  const { state, actionError, setIncludePrereleases } = useUpdates()
  if (!state) return <p className="muted">Loading…</p>

  const lastChecked = lastCheckedLabel(state.lastCheckedAt)
  return (
    <section aria-labelledby="app-updates" className="settings-section">
      <h2 id="app-updates" className="section-label">
        GW Helper {state.currentVersion}
      </h2>
      <div className="card card--padded update-settings-card">
        <div className="update-settings-row">
          <div className="update-settings-status">
            <p role="status">{updateStatusLabel(state)}</p>
            {lastChecked && <p className="muted">{lastChecked}</p>}
            {actionError && (
              <p className="error-text" role="alert">
                {actionError}
              </p>
            )}
          </div>
          <UpdateAction state={state} />
        </div>
        {state.status === 'available' && (
          <a href={state.releaseUrl} target="_blank" rel="noreferrer" className="inline-link">
            Release notes
          </a>
        )}
        <label className="update-settings-option">
          <input
            type="checkbox"
            checked={state.includePrereleases}
            disabled={state.status === 'disabled'}
            onChange={(event) => void setIncludePrereleases(event.target.checked)}
          />
          Include beta versions
        </label>
        <p className="muted">
          {state.canAutoInstall
            ? 'Updates download in the background and install when you restart GW Helper.'
            : 'GW Helper checks for new versions and opens the installer in your browser.'}{' '}
          It checks at launch and every 6 hours.
        </p>
      </div>
    </section>
  )
}
