import { relativeTime } from '@renderer/lib/account-format.ts'
import type { SyncStatus } from '@renderer/sync/sync-context.tsx'

export function syncLabel(status: SyncStatus, lastSyncedAt: Date | null, now: Date): string {
  if (status === 'loading') return 'Syncing…'
  if (status === 'error' && !lastSyncedAt) return 'Sync failed'
  if (!lastSyncedAt) return 'Not synced'
  const label = `Synced ${relativeTime(lastSyncedAt, now)}`
  return status === 'error' ? `${label} · last sync failed` : label
}
