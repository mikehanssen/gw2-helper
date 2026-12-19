import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Play, RefreshCw, Square } from 'lucide-react'
import { ConfirmDialog } from '@renderer/components/ui/confirm-dialog.tsx'
import { SessionChanges } from '@renderer/components/wallet/session-changes.tsx'
import { formatClockTime, formatDuration } from '@renderer/lib/format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import type { ActiveWalletSession, WalletSession, WalletSessionPreview } from '@shared/wallet-session.ts'

const ELAPSED_REFRESH_MS = 15_000

const fetchPreview: AccountResourceFetcher<WalletSessionPreview> = (input) => window.gwHelper.wallet.getSessionPreview(input)

interface SessionDialogProps {
  isOpen: boolean
  title: string
  subtitle: string
  onClose: () => void
  children: ReactNode
  actions: ReactNode
}

function SessionDialog({ isOpen, title, subtitle, onClose, children, actions }: Readonly<SessionDialogProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog ref={dialogRef} className="dialog wallet-session-dialog" aria-labelledby="wallet-session-title" onCancel={onClose}>
      <h2 id="wallet-session-title">{title}</h2>
      <p>{subtitle}</p>
      <div className="wallet-session-dialog-body">{children}</div>
      <div className="dialog-actions">{actions}</div>
    </dialog>
  )
}

interface LiveSessionDialogProps {
  accountId: string
  session: ActiveWalletSession
  isOpen: boolean
  onClose: () => void
  onStop: () => void
}

/** Changes since the session started, from the wallet and items the API reports (both lag a few minutes). */
function LiveSessionDialog({ accountId, session, isOpen, onClose, onStop }: Readonly<LiveSessionDialogProps>) {
  const { discard, isBusy } = useWalletSession()
  const { data: preview, isLoading, error, refresh } = useAccountResource(accountId, isOpen, fetchPreview)
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false)
  const now = useNow(ELAPSED_REFRESH_MS)
  const startedAt = new Date(session.startedAt)

  return (
    <>
      <SessionDialog
        isOpen={isOpen && !isConfirmingDiscard}
        title="Play session"
        subtitle={`Started ${formatClockTime(startedAt)} · running ${formatDuration(startedAt, now)}. The API updates wallets and inventories every few minutes.`}
        onClose={onClose}
        actions={
          <>
            <button type="button" className="btn btn--compact btn--danger-text" onClick={() => setIsConfirmingDiscard(true)} disabled={isBusy}>
              Discard
            </button>
            <button type="button" className="btn btn--compact" onClick={refresh} disabled={isLoading}>
              <RefreshCw size={14} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
              Refresh
            </button>
            <button type="button" className="btn btn--compact btn--accent-outline" onClick={onStop} disabled={isBusy}>
              <Square size={14} strokeWidth={2} aria-hidden="true" />
              Stop session
            </button>
          </>
        }
      >
        {error && <p className="small wallet-session-error">Couldn’t load session changes: {error}</p>}
        {preview ? (
          <SessionChanges
            changes={preview.changes}
            itemChanges={preview.itemChanges}
            itemValues={preview.itemValues}
            startedAt={session.startedAt}
            endedAt={preview.fetchedAt}
          />
        ) : (
          <p className="muted small">Loading changes…</p>
        )}
      </SessionDialog>
      <ConfirmDialog
        isOpen={isConfirmingDiscard}
        title="Discard this session?"
        message="The session ends without being saved."
        confirmLabel="Discard"
        onCancel={() => setIsConfirmingDiscard(false)}
        onConfirm={() => {
          setIsConfirmingDiscard(false)
          onClose()
          void discard()
        }}
      />
    </>
  )
}

function SummaryDialog({ session, onClose }: Readonly<{ session: WalletSession | null; onClose: () => void }>) {
  const { navigate } = useNavigation()
  const subtitle = session
    ? `${formatClockTime(new Date(session.startedAt))}–${formatClockTime(new Date(session.endedAt))} · ${formatDuration(new Date(session.startedAt), new Date(session.endedAt))}`
    : ''

  return (
    <SessionDialog
      isOpen={session !== null}
      title="Session saved"
      subtitle={subtitle}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="btn btn--compact"
            onClick={() => {
              onClose()
              navigate({ name: 'play-sessions' })
            }}
          >
            All sessions
          </button>
          <button type="button" className="btn btn--compact btn--accent-outline" onClick={onClose} autoFocus>
            Close
          </button>
        </>
      }
    >
      {session && (
        <SessionChanges
          changes={session.changes}
          itemChanges={session.itemChanges}
          itemValues={session.itemValues}
          startedAt={session.startedAt}
          endedAt={session.endedAt}
        />
      )}
    </SessionDialog>
  )
}

/** Top-bar start/stop for tracking wallet changes during a play session. */
export function WalletSessionControl({ accountId }: Readonly<{ accountId: string }>) {
  const { state, isBusy, error, start, stop } = useWalletSession()
  const [isLiveOpen, setIsLiveOpen] = useState(false)
  const [stopped, setStopped] = useState<WalletSession | null>(null)
  const now = useNow(ELAPSED_REFRESH_MS)
  const active = state.active

  async function onStop() {
    setIsLiveOpen(false)
    setStopped(await stop())
  }

  return (
    <div className="wallet-session-control" title={error ?? undefined}>
      {active ? (
        <>
          <button type="button" className="btn btn--small btn--accent-outline wallet-session-pill" onClick={() => setIsLiveOpen(true)}>
            <span className="wallet-session-dot" aria-hidden="true" />
            Session {formatDuration(new Date(active.startedAt), now)}
          </button>
          <button
            type="button"
            className="btn btn--small btn--secondary"
            onClick={() => void onStop()}
            disabled={isBusy}
            aria-label="Stop wallet session"
          >
            <Square size={14} strokeWidth={2} aria-hidden="true" />
            Stop
          </button>
          <LiveSessionDialog
            accountId={accountId}
            session={active}
            isOpen={isLiveOpen}
            onClose={() => setIsLiveOpen(false)}
            onStop={() => void onStop()}
          />
        </>
      ) : (
        <button
          type="button"
          className="btn btn--small btn--secondary"
          onClick={() => void start()}
          disabled={isBusy}
          title="Snapshot your wallet, inventory and material storage now and see what changes while you play"
        >
          <Play size={14} strokeWidth={2} aria-hidden="true" />
          {isBusy ? 'Starting' : 'Start session'}
        </button>
      )}
      {error && <span className="wallet-session-error small">Session failed</span>}
      <SummaryDialog session={stopped} onClose={() => setStopped(null)} />
    </div>
  )
}
