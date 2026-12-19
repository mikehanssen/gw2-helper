import { useSession } from '@renderer/session/session-context.tsx'

interface LoadErrorProps {
  /** What failed to load, e.g. "your bank". */
  subject: string
  error: string | null
  /** Previously loaded data is still on screen. */
  hasData?: boolean
  className?: string
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function LoadError({ subject, error, hasData = false, className }: Readonly<LoadErrorProps>) {
  const { isOffline, retryConnection } = useSession()
  if (!error) return null
  if (isOffline) {
    return (
      <p className={className ? `muted ${className}` : 'muted'} role="status">
        {hasData ? `Showing ${subject} as last loaded; you're offline.` : `${capitalize(subject)} isn't available offline.`}{' '}
        <button type="button" className="link-button" onClick={() => void retryConnection()}>
          Retry
        </button>
      </p>
    )
  }
  return (
    <p className={className ? `error-text ${className}` : 'error-text'} role="alert">
      Could not load {subject}: {error}
      {hasData ? ' Showing the last loaded results.' : ''}
    </p>
  )
}
