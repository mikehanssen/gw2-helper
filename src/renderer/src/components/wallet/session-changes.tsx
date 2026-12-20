import { ItemChangeList } from '@renderer/components/wallet/item-change-list.tsx'
import { SessionChart } from '@renderer/components/wallet/session-chart.tsx'
import { SessionSnapshots } from '@renderer/components/wallet/session-snapshots.tsx'
import { SessionTrades } from '@renderer/components/wallet/session-trades.tsx'
import { SessionValue } from '@renderer/components/wallet/session-value.tsx'
import { WalletChangeList } from '@renderer/components/wallet/wallet-change-list.tsx'
import { createItemLookup } from '@renderer/wallet-session/item-lookup.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { valueItemChanges } from '@shared/loot-value.ts'
import { breakdownSession, sessionTimeline } from '@shared/session-breakdown.ts'
import type { SessionDetails } from '@shared/wallet-session.ts'

/** Session value and timeline, then wallet, item and Trading Post changes, each under its own heading. */
export function SessionChanges({ session }: Readonly<{ session: SessionDetails }>) {
  const { valuationMode } = useWalletSession()
  const { itemChanges, itemValues } = session
  const valued = itemChanges && itemValues ? valueItemChanges(itemChanges, itemValues, valuationMode).byItemId : undefined
  const points = sessionTimeline(session, valuationMode)
  const lookupItem = createItemLookup(session)
  const hasTradingPostItems = itemChanges !== null && (itemChanges.delivery.length > 0 || itemChanges.listings.length > 0)

  return (
    <div className="session-changes">
      <SessionValue
        breakdown={breakdownSession(session, valuationMode)}
        hasItems={itemChanges !== null}
        startedAt={session.startedAt}
        endedAt={session.endedAt}
      />
      <section className="session-changes-group">
        <h3 className="section-label">Over time</h3>
        <SessionChart points={points} />
        <SessionSnapshots
          checkpoints={session.checkpoints}
          points={points}
          currencies={session.changes}
          lookupItem={lookupItem}
        />
      </section>
      <section className="session-changes-group">
        <h3 className="section-label">Wallet</h3>
        <WalletChangeList changes={session.changes} />
      </section>
      <SessionTrades trades={session.trades} crafts={session.crafts} lookupItem={lookupItem} />
      {itemChanges ? (
        <>
          <section className="session-changes-group">
            <h3 className="section-label">Inventory</h3>
            <ItemChangeList changes={itemChanges.inventory} values={valued} emptyLabel="No inventory changes." />
          </section>
          <section className="session-changes-group">
            <h3 className="section-label">Material storage</h3>
            <ItemChangeList changes={itemChanges.materials} values={valued} emptyLabel="No material storage changes." />
          </section>
          {hasTradingPostItems && (
            <section className="session-changes-group">
              <h3 className="section-label">Trading Post</h3>
              <h4 className="faint small">Delivery box</h4>
              <ItemChangeList changes={itemChanges.delivery} values={valued} emptyLabel="No delivery box changes." />
              <h4 className="faint small">Listed for sale</h4>
              <ItemChangeList changes={itemChanges.listings} values={valued} emptyLabel="No listing changes." />
            </section>
          )}
        </>
      ) : (
        <p className="faint small">Items weren’t tracked for this session.</p>
      )}
    </div>
  )
}
