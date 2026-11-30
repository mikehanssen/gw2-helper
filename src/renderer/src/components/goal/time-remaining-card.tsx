import { ChevronRight } from 'lucide-react'
import { EtaSettingsForm } from '@renderer/components/goal/eta-settings.tsx'
import { formatDate, formatGold, formatHours, formatWeeks } from '@renderer/components/goal/format.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { useEta } from '@renderer/sync/use-eta.ts'
import { findEtaResource } from '@shared/legendary/eta/catalog.ts'
import type { EtaLine } from '@shared/legendary/eta/estimate.ts'
import type { SetId } from '@shared/legendary/tracker-types.ts'

function lineTime(line: EtaLine): string {
  const parts = [
    line.weeks > 0 ? formatWeeks(line.weeks) : null,
    line.hours > 0 ? formatHours(line.hours) : null,
    line.goldCopper > 0 ? formatGold(line.goldCopper) : null,
    line.isMissingPrice ? 'no TP price' : null
  ].filter((part): part is string => part !== null)
  return parts.join(' + ') || '—'
}

export function TimeRemainingCard({ setId }: Readonly<{ setId: SetId }>) {
  const { snapshot, trackerState, setEtaSettings, setPriority } = useSync()
  const { pair, observed } = useEta(setId)
  const { realistic, optimistic } = pair
  // Observed rates are per week; farm overrides are per hour, so only weekly caps can use them as hints.
  const weeklyObserved = Object.fromEntries(
    Object.entries(observed).filter(([id]) => findEtaResource(id)?.gate.kind === 'weeklyCap')
  )

  return (
    <section className="card eta-card" aria-labelledby="eta-title">
      <h2 id="eta-title" className="section-label">
        Time remaining
      </h2>
      {!snapshot ? (
        <p className="muted small">Needs a sync with the GW2 API.</p>
      ) : realistic.isDone ? (
        <p className="eta-done">Nothing left to collect for this set.</p>
      ) : (
        <>
          <div className="eta-value">≈ {formatWeeks(realistic.calendarWeeks)}</div>
          {realistic.completionDate && <div className="muted small">around {formatDate(realistic.completionDate)}</div>}
          <div className="eta-bottleneck">Bottleneck: {realistic.bottleneck}</div>
          <div className="muted small">
            Optimistic: {formatWeeks(optimistic.calendarWeeks)} at weekly caps ·{' '}
            {Object.keys(observed).length > 0 ? 'realistic uses your last 28 days' : 'realistic needs 7 days of history'}
          </div>

          <details className="disclosure">
            <summary>
              <ChevronRight size={14} strokeWidth={2} aria-hidden="true" className="disclosure-chevron" />
              Breakdown · {formatHours(realistic.farmHours)} farming · {formatGold(realistic.goldCopper)}
            </summary>
            <table className="eta-table">
              <thead>
                <tr>
                  <th scope="col">Resource</th>
                  <th scope="col">Left</th>
                  <th scope="col">Time / cost</th>
                </tr>
              </thead>
              <tbody>
                {realistic.lines.map((line) => (
                  <tr key={line.resourceId} className={line.label === realistic.bottleneck ? 'eta-row--bottleneck' : undefined}>
                    <td>
                      {line.label}
                      {line.isEstimatedDefault && line.rateSource === 'default' && <span className="faint"> · est.</span>}
                    </td>
                    <td>{Math.ceil(line.remaining).toLocaleString()}</td>
                    <td>{lineTime(line)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}

      <details className="disclosure">
        <summary>
          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" className="disclosure-chevron" />
          Calculator settings
        </summary>
        {/* Re-keyed on saved settings so the form shows what the main process stored. */}
        <EtaSettingsForm
          key={JSON.stringify(trackerState.eta)}
          settings={trackerState.eta}
          priority={trackerState.priority}
          currentRates={weeklyObserved}
          onSave={(settings) => void setEtaSettings(settings)}
          onPriorityChange={(priority) => void setPriority(priority)}
        />
      </details>
    </section>
  )
}
