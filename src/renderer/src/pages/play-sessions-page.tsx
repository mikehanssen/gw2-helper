import { WalletSessionHistory } from '@renderer/components/wallet/wallet-session-history.tsx'

export function PlaySessionsPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Play sessions</h1>
          <p className="muted">What you earned, spent and looted in each tracked session.</p>
        </div>
      </header>

      <WalletSessionHistory />
    </div>
  )
}
