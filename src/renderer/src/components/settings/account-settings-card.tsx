import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { RemoveAccountButton } from '@renderer/components/account/remove-account-button.tsx'
import { PermissionChips } from '@renderer/components/settings/permission-chips.tsx'
import { expansionSummary, initials, keyStorageLabel } from '@renderer/lib/account-format.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import type { AccountSummary } from '@shared/account.ts'


function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString()
}

export function AccountSettingsCard({ account }: Readonly<{ account: AccountSummary }>) {
  const { activeAccount, login } = useSession()
  const { status, lastSyncedAt, sync } = useSync()
  const [error, setError] = useState<string | null>(null)
  const isActive = activeAccount?.id === account.id

  async function switchTo() {
    setError(null)
    try {
      await login(account.id)
    } catch (caught) {
      setError(toErrorMessage(caught))
    }
  }

  const lastSynced = isActive
    ? lastSyncedAt
      ? lastSyncedAt.toLocaleString()
      : 'Not synced yet'
    : account.lastUsedAt
      ? new Date(account.lastUsedAt).toLocaleString()
      : 'Never'

  return (
    <article className="card account-settings-card" aria-label={account.name}>
      <div className="account-settings-head">
        <span className="avatar avatar--large" aria-hidden="true">
          {initials(account.name)}
        </span>
        <div className="account-settings-title">
          <div className="account-settings-name">
            <span>{account.name}</span>
            {isActive && <span className="badge badge--accent">Active</span>}
          </div>
          <div className="muted small">
            Key “{account.tokenName}” · since {formatDate(account.created)} · World {account.world}
          </div>
        </div>
        {isActive ? (
          <button type="button" className="btn btn--compact" onClick={sync} disabled={status === 'loading'}>
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {status === 'loading' ? 'Syncing' : 'Sync now'}
          </button>
        ) : (
          <button type="button" className="btn btn--compact" onClick={() => void switchTo()}>
            Switch to
          </button>
        )}
      </div>

      <dl className="meta-grid">
        <div>
          <dt>{isActive ? 'Last synced' : 'Last used'}</dt>
          <dd>{lastSynced}</dd>
        </div>
        <div>
          <dt>Expansions</dt>
          <dd>{expansionSummary(account.access)}</dd>
        </div>
        <div>
          <dt>Key storage</dt>
          <dd>{keyStorageLabel(window.gwHelper.platform)}</dd>
        </div>
      </dl>

      <PermissionChips granted={account.permissions} />

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      <div className="account-settings-foot">
        <RemoveAccountButton account={account} onError={setError} />
      </div>
    </article>
  )
}
