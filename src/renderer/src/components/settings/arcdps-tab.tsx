import { AlertTriangle, Check, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { BossListEditor } from '@renderer/components/arcdps/boss-list-editor.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { useIpcResource } from '@renderer/lib/use-ipc-resource.ts'
import type { IpcResourceState } from '@renderer/lib/use-ipc-resource.ts'
import type { ArcdpsStatus, FolderKind } from '@shared/arcdps/arcdps-status.ts'

const fetchStatus = () => window.gwHelper.arcdps.getStatus()

const LOG_DIR_SOURCE_LABELS: Readonly<Record<NonNullable<ArcdpsStatus['logging']['logDirSource']>, string>> = {
  override: 'Chosen by you',
  ini: 'From arcdps.ini',
  default: 'arcdps default'
}

function StatusLine({ isOk, children }: Readonly<{ isOk: boolean; children: ReactNode }>) {
  return (
    <li className={isOk ? 'arcdps-check arcdps-check--ok' : 'arcdps-check'}>
      {isOk ? <Check size={16} strokeWidth={2.5} aria-hidden="true" /> : <X size={16} strokeWidth={2.5} aria-hidden="true" />}
      <span>{children}</span>
    </li>
  )
}

function FolderRow({
  label,
  path,
  sourceLabel,
  kind,
  canReset,
  resource
}: Readonly<{
  label: string
  path: string | null
  sourceLabel: string | null
  kind: FolderKind
  canReset: boolean
  resource: IpcResourceState<ArcdpsStatus>
}>) {
  return (
    <div className="arcdps-folder">
      <div className="arcdps-folder-text">
        <span className="small faint">{label}</span>
        <span className="arcdps-path">{path ?? 'Not found'}</span>
        {sourceLabel && <span className="badge">{sourceLabel}</span>}
      </div>
      <div className="arcdps-folder-actions">
        <button
          type="button"
          className="btn btn--secondary btn--small"
          disabled={resource.isBusy}
          onClick={() => void resource.run(() => window.gwHelper.arcdps.chooseFolder(kind))}
        >
          Choose folder…
        </button>
        {canReset && (
          <button
            type="button"
            className="btn btn--small"
            disabled={resource.isBusy}
            onClick={() => void resource.run(() => window.gwHelper.arcdps.resetFolder(kind))}
          >
            {kind === 'gw2' ? 'Auto-detect' : 'Reset'}
          </button>
        )}
      </div>
    </div>
  )
}

function InstallCard({ status, resource }: Readonly<{ status: ArcdpsStatus; resource: IpcResourceState<ArcdpsStatus> }>) {
  return (
    <div className="card card--padded arcdps-card">
      <FolderRow
        label="Guild Wars 2 folder"
        path={status.gw2Dir}
        sourceLabel={status.gw2DirSource === 'user' ? 'Chosen by you' : status.gw2DirSource === 'auto' ? 'Detected' : null}
        kind="gw2"
        canReset={status.gw2DirSource === 'user'}
        resource={resource}
      />
      {status.gw2Dir === null ? (
        <p className="muted">
          GW Helper could not find Guild Wars 2. Choose the folder that contains <code>Gw2-64.exe</code> (inside your
          CrossOver or Whisky bottle on a Mac).
        </p>
      ) : (
        <ul className="arcdps-checks">
          <StatusLine isOk={status.isArcdpsInstalled}>
            {status.isArcdpsInstalled ? 'arcdps is installed' : 'arcdps is not installed (no d3d11.dll or dxgi.dll next to Gw2-64.exe)'}
          </StatusLine>
          <StatusLine isOk={status.hasConfig}>
            {status.hasConfig ? 'arcdps settings found' : 'arcdps.ini not found. Start the game once with arcdps installed.'}
          </StatusLine>
        </ul>
      )}
      {status.isGameRunning && (
        <p className="arcdps-warning" role="status">
          <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
          Guild Wars 2 is running. Close it to change arcdps settings: arcdps overwrites its settings when the game exits.
        </p>
      )}
    </div>
  )
}

function LoggingCard({ status, resource }: Readonly<{ status: ArcdpsStatus; resource: IpcResourceState<ArcdpsStatus> }>) {
  const { isEnabled, logDir, logDirSource } = status.logging
  return (
    <div className="card card--padded arcdps-card">
      <label className="update-settings-option">
        <input
          type="checkbox"
          checked={isEnabled ?? false}
          disabled={!status.hasConfig || status.isGameRunning || resource.isBusy}
          onChange={(event) => void resource.run(() => window.gwHelper.arcdps.setLogging(event.target.checked))}
        />
        Save combat logs for boss encounters
        {isEnabled === null && status.hasConfig && <span className="badge">Not set in arcdps.ini</span>}
      </label>
      <FolderRow
        label="Log folder"
        path={logDir}
        sourceLabel={logDirSource ? LOG_DIR_SOURCE_LABELS[logDirSource] : null}
        kind="logs"
        canReset={logDirSource === 'override'}
        resource={resource}
      />
    </div>
  )
}

export function ArcdpsTab() {
  const resource = useIpcResource(fetchStatus)
  const { data: status, isLoading, error, actionError, reload, run, isBusy } = resource

  if (!status) {
    return isLoading ? <p className="muted">Looking for Guild Wars 2…</p> : <LoadError subject="arcdps status" error={error} />
  }

  const canEditBosses = status.hasConfig && !status.isGameRunning
  return (
    <>
      <section aria-labelledby="arcdps-install" className="settings-section">
        <div className="arcdps-section-head">
          <h2 id="arcdps-install" className="section-label">
            Installation
          </h2>
          <RefreshButton isLoading={isLoading} onClick={reload} />
        </div>
        {actionError && (
          <p className="error-text" role="alert">
            {actionError}
          </p>
        )}
        <InstallCard status={status} resource={resource} />
      </section>

      {status.gw2Dir !== null && (
        <section aria-labelledby="arcdps-logging" className="settings-section">
          <h2 id="arcdps-logging" className="section-label">
            Combat logging
          </h2>
          <LoggingCard status={status} resource={resource} />
        </section>
      )}

      {status.hasConfig && (
        <section aria-labelledby="arcdps-bosses" className="settings-section">
          <h2 id="arcdps-bosses" className="section-label">
            Captured bosses
          </h2>
          <p className="muted small">
            arcdps logs raid, strike and fractal CM bosses by default. Add other targets or ignore defaults below. The
            default list is GW Helper&apos;s best guess; arcdps does not publish it.
          </p>
          <BossListEditor
            key={`${status.userIds.join(',')}|${status.ignoreIds.join(',')}|${JSON.stringify(status.customBossNames)}`}
            saved={status}
            isDisabled={!canEditBosses}
            isSaving={isBusy}
            onSave={(lists) => void run(() => window.gwHelper.arcdps.setBosses(lists))}
          />
        </section>
      )}
    </>
  )
}
