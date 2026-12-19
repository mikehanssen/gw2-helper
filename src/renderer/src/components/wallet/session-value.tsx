import { useState } from 'react'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { formatGold, formatSignedGold } from '@renderer/lib/format.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { goldPerHour } from '@shared/loot-value.ts'
import type { ValuationMode } from '@shared/loot-value.ts'
import { summarizeSessionValue } from '@shared/wallet-session.ts'
import type { WalletSession } from '@shared/wallet-session.ts'

const MODE_OPTIONS: readonly { value: ValuationMode; label: string }[] = [
  { value: 'instant-sell', label: 'Instant sell' },
  { value: 'listing', label: 'Sell listing' },
  { value: 'vendor', label: 'Vendor' }
]

interface SessionValueProps {
  session: Pick<WalletSession, 'changes' | 'itemChanges' | 'itemValues'>
  /** Session span for the hourly rate; `endedAt` is "now" while the session runs. */
  startedAt: string
  endedAt: string
}

function UseAsGoldPerHour({ copperPerHour }: Readonly<{ copperPerHour: number }>) {
  const { trackerState, setEtaSettings } = useSync()
  const [isSaved, setIsSaved] = useState(false)
  const isCurrent = trackerState.eta.goldPerHourCopper === copperPerHour
  if (copperPerHour <= 0) return null
  return (
    <div className="session-value-action">
      <button
        type="button"
        className="btn btn--compact"
        disabled={isCurrent}
        onClick={() => {
          void setEtaSettings({ ...trackerState.eta, goldPerHourCopper: copperPerHour }).then(() => setIsSaved(true))
        }}
      >
        Use as my gold per hour
      </button>
      {(isSaved || isCurrent) && (
        <span className="faint small" role="status">
          The legendary time-remaining calculator now uses {formatGold(copperPerHour)} per hour.
        </span>
      )}
    </div>
  )
}

/** Coin plus looted items at Trading Post or vendor prices, and the hourly rate. */
export function SessionValue({ session, startedAt, endedAt }: Readonly<SessionValueProps>) {
  const { valuationMode, setValuationMode } = useWalletSession()
  const value = summarizeSessionValue(session, valuationMode)
  const perHour = goldPerHour(value.total, startedAt, endedAt)

  return (
    <section className="session-changes-group session-value" aria-label="Session value">
      <div className="session-value-head">
        <h3 className="section-label">Value</h3>
        <SegmentedControl
          label="Value items at"
          options={MODE_OPTIONS}
          value={valuationMode}
          onChange={setValuationMode}
          size="small"
        />
      </div>
      <dl className="session-value-figures">
        <div>
          <dt className="faint small">Coin</dt>
          <dd>{formatSignedGold(value.coin)}</dd>
        </div>
        <div>
          <dt className="faint small">Items</dt>
          <dd>{value.items === null ? 'Unavailable' : formatSignedGold(value.items)}</dd>
        </div>
        <div>
          <dt className="faint small">Total</dt>
          <dd className="session-value-total">{formatSignedGold(value.total)}</dd>
        </div>
        <div>
          <dt className="faint small">Per hour</dt>
          <dd>{perHour === null ? '—' : formatSignedGold(perHour)}</dd>
        </div>
      </dl>
      {value.items === null && session.itemChanges && (
        <p className="faint small">Item prices couldn’t be loaded for this session, so only coin is counted.</p>
      )}
      {valuationMode !== 'vendor' && value.items !== null && (
        <p className="faint small">Trading Post values are after the 15% fees; account-bound items count at vendor value.</p>
      )}
      {perHour !== null && <UseAsGoldPerHour copperPerHour={perHour} />}
    </section>
  )
}
