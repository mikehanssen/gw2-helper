import type { Feature } from '@renderer/features/feature-registry.ts'
import { useSession } from '@renderer/session/session-context.tsx'

interface SidebarProps {
  features: readonly Feature[]
  activeFeatureId: string
  onSelect: (featureId: string) => void
}

export function Sidebar({ features, activeFeatureId, onSelect }: Readonly<SidebarProps>) {
  const { activeAccount, logout } = useSession()

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">GW Helper</div>

      <nav className="sidebar-nav" aria-label="Main">
        {features.map((feature) => (
          <button
            key={feature.id}
            type="button"
            className={feature.id === activeFeatureId ? 'nav-item nav-item--active' : 'nav-item'}
            aria-current={feature.id === activeFeatureId ? 'page' : undefined}
            onClick={() => onSelect(feature.id)}
          >
            <span className="nav-item-icon" aria-hidden="true">
              {feature.icon}
            </span>
            {feature.label}
          </button>
        ))}
      </nav>

      {activeAccount && (
        <div className="sidebar-account">
          <div className="sidebar-account-label">Signed in as</div>
          <div className="sidebar-account-name" title={activeAccount.name}>
            {activeAccount.name}
          </div>
          <button type="button" className="button button--ghost" onClick={logout}>
            Switch account
          </button>
        </div>
      )}
    </aside>
  )
}
