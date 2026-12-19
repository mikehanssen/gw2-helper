import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@renderer/components/ui/confirm-dialog.tsx'
import { SessionChanges } from '@renderer/components/wallet/session-changes.tsx'
import { formatClockTime, formatDate, formatDuration, formatSignedGold } from '@renderer/lib/format.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { goldPerHour } from '@shared/loot-value.ts'
import type { ValuationMode } from '@shared/loot-value.ts'
import { countSessionChanges, summarizeSessionValue } from '@shared/wallet-session.ts'
import type { WalletSession } from '@shared/wallet-session.ts'

function sessionLabel(session: Readonly<WalletSession>): string {
  const startedAt = new Date(session.startedAt)
  const endedAt = new Date(session.endedAt)
  return `${formatDate(startedAt)} · ${formatClockTime(startedAt)}–${formatClockTime(endedAt)} (${formatDuration(startedAt, endedAt)})`
}

function changeLabel(count: number): string {
  return `${count} ${count === 1 ? 'change' : 'changes'}`
}

/** "+12g 40s/h", so farms can be compared at a glance; null for sessions too short to rate. */
function rateLabel(session: Readonly<WalletSession>, mode: ValuationMode): string | null {
  const perHour = goldPerHour(summarizeSessionValue(session, mode).total, session.startedAt, session.endedAt)
  return perHour === null ? null : `${formatSignedGold(perHour)}/h`
}

/** Stored play sessions, newest first; each expands to show its wallet changes. */
export function WalletSessionHistory() {
  const { state, isBusy, remove, valuationMode } = useWalletSession()
  const [pendingRemoval, setPendingRemoval] = useState<WalletSession | null>(null)

  return (
    <section className="wallet-sessions" aria-label="Play sessions">
      {state.history.length === 0 ? (
        <p className="muted small">Start a session from the top bar to see what you earn, spend and loot while playing.</p>
      ) : (
        <ul className="wallet-session-list">
          {state.history.map((session, index) => (
            <li key={session.id} className="card wallet-session-card">
              <details open={index === 0}>
                <summary>
                  <span className="wallet-session-label">{sessionLabel(session)}</span>
                  <span className="faint small">
                    {[rateLabel(session, valuationMode), changeLabel(countSessionChanges(session))]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </summary>
                <SessionChanges
                  changes={session.changes}
                  itemChanges={session.itemChanges}
                  itemValues={session.itemValues}
                  startedAt={session.startedAt}
                  endedAt={session.endedAt}
                />
                <div className="wallet-session-card-actions">
                  <button
                    type="button"
                    className="btn btn--danger-text small"
                    onClick={() => setPendingRemoval(session)}
                    disabled={isBusy}
                  >
                    <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        isOpen={pendingRemoval !== null}
        title="Delete this session?"
        message={pendingRemoval ? sessionLabel(pendingRemoval) : ''}
        confirmLabel="Delete"
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (pendingRemoval) void remove(pendingRemoval.id)
          setPendingRemoval(null)
        }}
      />
    </section>
  )
}
