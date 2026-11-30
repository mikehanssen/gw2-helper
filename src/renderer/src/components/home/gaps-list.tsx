import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import type { ShoppingRow } from '@shared/legendary/derived/shopping-list.ts'

export function GapsList({ rows }: Readonly<{ rows: readonly ShoppingRow[] }>) {
  if (rows.length === 0) return <p className="muted">No material gaps. Everything is covered.</p>

  return (
    <div className="card gaps-list">
      {rows.map((row) => (
        <div key={row.materialId} className="gap-row">
          <div className="gap-row-text">
            <div className="gap-row-name">{row.label}</div>
            <div className="faint small">{row.source}</div>
          </div>
          <div className="gap-row-bar">
            <ProgressBar value={row.have} max={row.need} variant="gold" size={6} label={`${row.label}: ${row.have} of ${row.need}`} />
          </div>
          <div className="gap-row-count">
            {row.have.toLocaleString()}
            <span className="faint"> / {row.need.toLocaleString()}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
