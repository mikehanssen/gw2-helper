import { useState } from 'react'
import { WifiOff } from 'lucide-react'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'

/** Shown while the GW2 API was unreachable at login; saved data stays usable until a retry reconnects. */
export function OfflineBanner() {
  const { activeAccount, isOffline, retryConnection } = useSession()
  const [isRetrying, setIsRetrying] = useState(false)
  const now = useNow()
  if (!isOffline || !activeAccount) return null

  const retry = async () => {
    setIsRetrying(true)
    await retryConnection()
    setIsRetrying(false)
  }
  const verified = activeAccount.lastUsedAt
    ? ` Account last verified ${relativeTime(new Date(activeAccount.lastUsedAt), now)}.`
    : ''

  return (
    <div className="offline-banner" role="status">
      <WifiOff size={16} strokeWidth={2} aria-hidden="true" />
      <span className="offline-banner-text">
        Offline: the Guild Wars 2 API can't be reached, so only saved data is shown.{verified}
      </span>
      <button type="button" className="btn btn--secondary btn--small" onClick={() => void retry()} disabled={isRetrying}>
        {isRetrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  )
}
