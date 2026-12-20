import { formatClockTime, formatSignedGold } from '@renderer/lib/format.ts'
import type { TimelinePoint } from '@shared/session-breakdown.ts'

const WIDTH = 640
const HEIGHT = 180
const PADDING = { top: 12, right: 12, bottom: 22, left: 12 }

type SeriesKey = 'earned' | 'outgoing' | 'net'

const SERIES: readonly { key: SeriesKey; label: string; className: string }[] = [
  { key: 'earned', label: 'Earned', className: 'session-chart-line--earned' },
  { key: 'outgoing', label: 'Spent & used', className: 'session-chart-line--outgoing' },
  { key: 'net', label: 'Net', className: 'session-chart-line--net' }
]

interface Scale {
  x: (at: string) => number
  y: (copper: number) => number
}

function createScale(points: readonly TimelinePoint[]): Scale {
  const times = points.map((point) => Date.parse(point.at))
  const first = Math.min(...times)
  const span = Math.max(Math.max(...times) - first, 1)
  const values = points.flatMap((point) => SERIES.map(({ key }) => point[key]))
  const low = Math.min(0, ...values)
  const range = Math.max(Math.max(0, ...values) - low, 1)
  const plotWidth = WIDTH - PADDING.left - PADDING.right
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom
  return {
    x: (at) => PADDING.left + ((Date.parse(at) - first) / span) * plotWidth,
    y: (copper) => PADDING.top + (1 - (copper - low) / range) * plotHeight
  }
}

function describeChart(points: readonly TimelinePoint[]): string {
  const last = points.at(-1)
  if (!last) return ''
  return `Session over time: earned ${formatSignedGold(last.earned)}, spent and used ${formatSignedGold(-last.outgoing)}, net ${formatSignedGold(last.net)}.`
}

/** Earned, spent and net at every snapshot; hover a dot for its figures. The snapshot list below has the numbers. */
export function SessionChart({ points }: Readonly<{ points: readonly TimelinePoint[] }>) {
  if (points.length < 2) {
    return <p className="faint small">The chart fills in as snapshots are taken, about every 5 minutes.</p>
  }
  const scale = createScale(points)
  const first = points[0]
  const last = points.at(-1)

  return (
    <figure className="session-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={describeChart(points)}>
        <line
          className="session-chart-zero"
          x1={PADDING.left}
          x2={WIDTH - PADDING.right}
          y1={scale.y(0)}
          y2={scale.y(0)}
        />
        {SERIES.map(({ key, label, className }) => (
          <g key={key} className={className}>
            <polyline points={points.map((point) => `${scale.x(point.at)},${scale.y(point[key])}`).join(' ')} />
            {points.map((point) => (
              <circle key={point.at} cx={scale.x(point.at)} cy={scale.y(point[key])} r={3}>
                <title>{`${formatClockTime(new Date(point.at))} · ${label} ${formatSignedGold(key === 'outgoing' ? -point[key] : point[key])}`}</title>
              </circle>
            ))}
          </g>
        ))}
        {first && (
          <text className="session-chart-axis" x={PADDING.left} y={HEIGHT - 6}>
            {formatClockTime(new Date(first.at))}
          </text>
        )}
        {last && (
          <text className="session-chart-axis" x={WIDTH - PADDING.right} y={HEIGHT - 6} textAnchor="end">
            {formatClockTime(new Date(last.at))}
          </text>
        )}
      </svg>
      <figcaption className="session-chart-legend small">
        {SERIES.map(({ key, label, className }) => (
          <span key={key} className={`session-chart-key ${className}`}>
            <span className="session-chart-swatch" aria-hidden="true" />
            {label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
