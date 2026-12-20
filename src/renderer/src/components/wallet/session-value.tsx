import { useState } from 'react'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { formatGold, formatSignedGold } from '@renderer/lib/format.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { VALUATION_MODE_OPTIONS } from '@renderer/wallet-session/valuation-mode.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { goldPerHour } from '@shared/loot-value.ts'
import type { SessionBreakdown } from '@shared/session-breakdown.ts'

interface SessionValueProps {
  breakdown: SessionBreakdown
  /** Whether items were tracked at all; when not, item figures are left out. */
  hasItems: boolean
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

function Figure({ label, value, title, isHeadline = false }: Readonly<{ label: string; value: string; title: string; isHeadline?: boolean }>) {
  return (
    <div title={title}>
      <dt className="faint small">{label}</dt>
      <dd className={isHeadline ? 'session-value-total' : undefined}>{value}</dd>
    </div>
  )
}

/** What the session earned, where it went, and the hourly rate (based on what was earned). */
export function SessionValue({ breakdown, hasItems, startedAt, endedAt }: Readonly<SessionValueProps>) {
  const { valuationMode, setValuationMode } = useWalletSession()
  const perHour = goldPerHour(breakdown.earned, startedAt, endedAt)
  const hasItemFigures = hasItems && breakdown.hasItemValues

  return (
    <section className="session-changes-group session-value" aria-label="Session value">
      <div className="session-value-head">
        <h3 className="section-label">Value</h3>
        <SegmentedControl
          label="Value items at"
          options={VALUATION_MODE_OPTIONS}
          value={valuationMode}
          onChange={setValuationMode}
          size="small"
        />
      </div>
      <dl className="session-value-figures">
        <Figure
          label="Earned"
          value={formatSignedGold(breakdown.earned)}
          title={`Coin income ${formatGold(breakdown.coinIncome)} plus loot ${formatGold(breakdown.loot)}, whatever you spent it on afterwards`}
          isHeadline
        />
        <Figure label="Per hour" value={perHour === null ? '—' : formatSignedGold(perHour)} title="Earned per hour" />
        <Figure
          label="Spent"
          value={formatGold(breakdown.spent)}
          title="Coin spent outside Trading Post purchases: vendors, waypoints, repairs, listing fees, gem exchange"
        />
        <Figure
          label="Bought"
          value={formatGold(breakdown.bought)}
          title="Paid for Trading Post purchases; the items count at that price, so buying doesn’t lower what you earned"
        />
        {hasItemFigures && (
          <>
            <Figure label="Sold" value={formatGold(breakdown.sold)} title="Value of items you owned before the session and sold" />
            <Figure
              label="Used up"
              value={formatGold(breakdown.usedUp)}
              title="Items consumed, salvaged, deleted or used in crafts the API doesn’t list (such as the Mystic Forge)"
            />
          </>
        )}
        <Figure label="Net" value={formatSignedGold(breakdown.net)} title="Earned minus spent, sold and used up" />
      </dl>
      {breakdown.crafted > 0 && (
        <p className="faint small">
          {breakdown.crafted} {breakdown.crafted === 1 ? 'craft' : 'crafts'} found; crafted items count at the value of
          their ingredients, so crafting neither earns nor loses.
        </p>
      )}
      {hasItems && !breakdown.hasItemValues && (
        <p className="faint small">Item prices couldn’t be loaded for this session, so only coin is counted.</p>
      )}
      {valuationMode !== 'vendor' && hasItemFigures && (
        <p className="faint small">Trading Post values are after the 15% fees; account-bound items count at vendor value.</p>
      )}
      {perHour !== null && <UseAsGoldPerHour copperPerHour={perHour} />}
    </section>
  )
}
