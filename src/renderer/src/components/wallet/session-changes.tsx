import { ItemChangeList } from '@renderer/components/wallet/item-change-list.tsx'
import { WalletChangeList } from '@renderer/components/wallet/wallet-change-list.tsx'
import type { WalletSession } from '@shared/wallet-session.ts'

type SessionChangesProps = Pick<WalletSession, 'changes' | 'itemChanges'>

/** Wallet, inventory and material storage changes of one session, each under its own heading. */
export function SessionChanges({ changes, itemChanges }: Readonly<SessionChangesProps>) {
  return (
    <div className="session-changes">
      <section className="session-changes-group">
        <h3 className="section-label">Wallet</h3>
        <WalletChangeList changes={changes} />
      </section>
      {itemChanges ? (
        <>
          <section className="session-changes-group">
            <h3 className="section-label">Inventory</h3>
            <ItemChangeList changes={itemChanges.inventory} emptyLabel="No inventory changes." />
          </section>
          <section className="session-changes-group">
            <h3 className="section-label">Material storage</h3>
            <ItemChangeList changes={itemChanges.materials} emptyLabel="No material storage changes." />
          </section>
        </>
      ) : (
        <p className="faint small">Items weren’t tracked for this session.</p>
      )}
    </div>
  )
}

