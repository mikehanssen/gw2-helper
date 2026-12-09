import type { ChecklistState } from '@renderer/components/dashboard/use-checklist.ts'
import { CopyButton } from '@renderer/components/ui/copy-button.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'
import { nextPactAgentMove, pactAgentsToday } from '@shared/pact-supply-agents.ts'

/** Locations follow a fixed 7-day rotation, so this widget needs no API call. */
export function PactAgentsSection({ checklist }: Readonly<{ checklist: ChecklistState }>) {
  const now = useNow()
  const agents = pactAgentsToday(now)
  const doneCount = agents.filter((agent) => checklist.done.has(agent.name)).length

  return (
    <section aria-labelledby="pact-agents-title">
      <div className="section-head">
        <h2 id="pact-agents-title" className="section-label">
          Pact Supply Network Agents
        </h2>
      </div>
      <LoadError subject="the Pact agent check marks" error={checklist.error} className="resource-error" />
      <div className="card pact-agents-card">
        <div className="pact-agents-card-head">
          <span className="pact-agents-count">
            {doneCount} / {agents.length} done today
          </span>
          <span className="faint small">
            Purchases reset in {countdown(nextDailyReset(now), now)} · Agents move in{' '}
            {countdown(nextPactAgentMove(now), now)}
          </span>
        </div>
        <ul className="pact-agents-list">
          {agents.map((agent) => {
            const isDone = checklist.done.has(agent.name)
            return (
              <li key={agent.name} className={isDone ? 'pact-agent pact-agent--done' : 'pact-agent'}>
                <label className="pact-agent-check">
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={(event) => checklist.setDone(agent.name, event.target.checked)}
                  />
                  <span className="pact-agent-name">
                    {agent.name}
                    <span className="faint small"> · {agent.region}</span>
                  </span>
                </label>
                <span className="pact-agent-location">
                  {agent.location.name}
                  <span className="faint small"> · {agent.location.map}</span>
                </span>
                <CopyButton
                  text={agent.chatLink}
                  label={agent.chatLink}
                  ariaLabel={`Copy chat link for ${agent.name} at ${agent.location.name}`}
                />
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
