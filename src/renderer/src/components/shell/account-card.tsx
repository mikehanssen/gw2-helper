import { initials } from '@renderer/lib/account-format.ts'
import { syncLabel } from '@renderer/lib/sync-label.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'

export function AccountCard() {
  const { activeAccount } = useSession()
  const { status, lastSyncedAt } = useSync()
  const { navigate } = useNavigation()
  const now = useNow()
  if (!activeAccount) return null

  return (
    <button type="button" className="account-card" onClick={() => navigate({ name: 'settings', tab: 'accounts' })}>
      <span className="avatar" aria-hidden="true">
        {initials(activeAccount.name)}
      </span>
      <span className="account-card-text">
        <span className="account-card-name">{activeAccount.name}</span>
        <span className="account-card-sync">
          <span className={`sync-dot sync-dot--${status}`} aria-hidden="true" />
          {syncLabel(status, lastSyncedAt, now)}
        </span>
      </span>
    </button>
  )
}
