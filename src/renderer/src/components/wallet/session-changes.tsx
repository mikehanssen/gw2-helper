import { ItemChangeList } from '@renderer/components/wallet/item-change-list.tsx'
import { SessionValue } from '@renderer/components/wallet/session-value.tsx'
import { WalletChangeList } from '@renderer/components/wallet/wallet-change-list.tsx'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { valueItemChanges } from '@shared/loot-value.ts'
import type { WalletSession } from '@shared/wallet-session.ts'

interface SessionChangesProps extends Pick<WalletSession, 'changes' | 'itemChanges' | 'itemValues'> {
  startedAt: string
  /** The session's end, or when the preview was fetched while it still runs. */
  endedAt: string
}

/** Session value, then wallet, inventory and material storage changes, each under its own heading. */
export function SessionChanges({ changes, itemChanges, itemValues, startedAt, endedAt }: Readonly<SessionChangesProps>) {
  const { valuationMode } = useWalletSession()
  const valued = itemChanges && itemValues ? valueItemChanges(itemChanges, itemValues, valuationMode).byItemId : undefined

  return (
    <div className="session-changes">
      <SessionValue session={{ changes, itemChanges, itemValues }} startedAt={startedAt} endedAt={endedAt} />
      <section className="session-changes-group">
        <h3 className="section-label">Wallet</h3>
        <WalletChangeList changes={changes} />
      </section>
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
        </>
      ) : (
        <p className="faint small">Items weren’t tracked for this session.</p>
      )}
    </div>
  )
}
