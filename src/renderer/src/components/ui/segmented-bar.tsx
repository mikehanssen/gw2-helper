export type SegmentState = 'full' | 'partial' | 'empty'

interface SegmentedBarProps {
  segments: readonly SegmentState[]
  label: string
}

export function SegmentedBar({ segments, label }: Readonly<SegmentedBarProps>) {
  const full = segments.filter((segment) => segment === 'full').length
  return (
    <div
      className="segmented-bar"
      style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={full}
      aria-valuemin={0}
      aria-valuemax={segments.length}
    >
      {segments.map((segment, index) => (
        <div key={index} className={`segmented-bar-segment segmented-bar-segment--${segment}`} />
      ))}
    </div>
  )
}
