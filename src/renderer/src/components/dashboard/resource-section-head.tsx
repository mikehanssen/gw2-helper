import { RefreshCw } from 'lucide-react'
import { relativeTime } from '@renderer/lib/account-format.ts'

interface ResourceSectionHeadProps {
  titleId: string
  title: string
  /** ISO time of the data shown, or null before the first load. */
  fetchedAt: string | null
  isLoading: boolean
  onRefresh: () => void
  now: Date
}

/** Section title with "Updated …" and a Refresh link, shared by the API-backed dashboard widgets. */
export function ResourceSectionHead({ titleId, title, fetchedAt, isLoading, onRefresh, now }: Readonly<ResourceSectionHeadProps>) {
  return (
    <div className="section-head">
      <h2 id={titleId} className="section-label">
        {title}
      </h2>
      <span className="resource-section-actions">
        {fetchedAt && <span className="faint small">Updated {relativeTime(new Date(fetchedAt), now)}</span>}
        <button type="button" className="link-button" onClick={onRefresh} disabled={isLoading}>
          <RefreshCw size={14} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </span>
    </div>
  )
}
