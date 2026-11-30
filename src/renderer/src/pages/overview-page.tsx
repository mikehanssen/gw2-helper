import { useSession } from '@renderer/session/session-context.tsx'

export function OverviewPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null

  return (
    <div className="page">
      <h1>Welcome, {activeAccount.name}</h1>
      <dl className="detail-grid">
        <dt>Account created</dt>
        <dd>{new Date(activeAccount.created).toLocaleDateString()}</dd>
        <dt>Access</dt>
        <dd>{activeAccount.access.join(', ')}</dd>
        <dt>World ID</dt>
        <dd>{activeAccount.world}</dd>
        <dt>API key</dt>
        <dd>{activeAccount.tokenName}</dd>
        <dt>Permissions</dt>
        <dd>{activeAccount.permissions.join(', ')}</dd>
      </dl>
    </div>
  )
}
