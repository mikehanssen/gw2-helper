import { useId } from 'react'
import { ExternalLink } from 'lucide-react'
import { USEFUL_LINK_GROUPS, displayHost } from '@shared/useful-links.ts'
import type { UsefulLinkGroup } from '@shared/useful-links.ts'

function LinkGroup({ group }: Readonly<{ group: UsefulLinkGroup }>) {
  const headingId = useId()
  return (
    <section className="useful-links-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="section-label">
        {group.label}
      </h2>
      <ul className="useful-links-grid">
        {group.links.map((link) => (
          <li key={link.id}>
            <a href={link.url} target="_blank" rel="noreferrer" className="card useful-link">
              <span className="useful-link-heading">
                <span className="useful-link-name">{link.name}</span>
                <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="muted small">{link.description}</span>
              <span className="faint small">{displayHost(link.url)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function UsefulLinksPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Useful links</h1>
          <p className="muted">Community sites for Guild Wars 2. Links open in your browser.</p>
        </div>
      </header>
      {USEFUL_LINK_GROUPS.map((group) => (
        <LinkGroup key={group.id} group={group} />
      ))}
    </div>
  )
}
