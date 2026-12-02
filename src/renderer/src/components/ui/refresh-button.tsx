import { RefreshCw } from 'lucide-react'

interface RefreshButtonProps {
  isLoading: boolean
  onClick: () => void
}

/** The page-header refresh action; disabled and spinning while a load is in progress. */
export function RefreshButton({ isLoading, onClick }: Readonly<RefreshButtonProps>) {
  return (
    <button type="button" className="btn btn--secondary" onClick={onClick} disabled={isLoading}>
      <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
      {isLoading ? 'Refreshing' : 'Refresh'}
    </button>
  )
}
