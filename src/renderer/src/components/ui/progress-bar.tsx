interface ProgressBarProps {
  value: number
  max: number
  variant?: 'accent' | 'gold' | 'neutral'
  size?: 4 | 6 | 8
  label: string
  /** Darker track for use on accent panels. */
  isOnAccent?: boolean
}

export function ProgressBar({ value, max, variant = 'accent', size = 6, label, isOnAccent = false }: Readonly<ProgressBarProps>) {
  const safeMax = Math.max(max, 1)
  const clamped = Math.min(Math.max(value, 0), safeMax)
  const percent = max <= 0 ? 100 : (clamped / safeMax) * 100
  const className = ['progress', `progress--${size}`, `progress--${variant}`, isOnAccent ? 'progress--on-accent' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className} role="progressbar" aria-label={label} aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={safeMax}>
      <div className="progress-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
