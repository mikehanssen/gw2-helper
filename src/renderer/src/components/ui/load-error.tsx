interface LoadErrorProps {
  /** What failed to load, e.g. "your bank". */
  subject: string
  error: string | null
  /** Previously loaded data is still on screen. */
  hasData?: boolean
  className?: string
}

export function LoadError({ subject, error, hasData = false, className }: Readonly<LoadErrorProps>) {
  if (!error) return null
  return (
    <p className={className ? `error-text ${className}` : 'error-text'} role="alert">
      Could not load {subject}: {error}
      {hasData ? ' Showing the last loaded results.' : ''}
    </p>
  )
}
