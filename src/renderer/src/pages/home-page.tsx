import { Plus } from 'lucide-react'
import { GapsList } from '@renderer/components/home/gaps-list.tsx'
import { GoalCard } from '@renderer/components/home/goal-card.tsx'
import { NextUpCard } from '@renderer/components/home/next-up-card.tsx'
import { expansionName, expansions, firstName } from '@renderer/lib/account-format.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { isOpen } from '@shared/legendary/derived/goal-progress.ts'
import { nextSteps } from '@shared/legendary/derived/next-steps.ts'
import { biggestGaps } from '@shared/legendary/derived/shopping-list.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'

const NEXT_UP_LIMIT = 3
const GAPS_LIMIT = 5
const ALL_EXPANSIONS_COUNT = 5

export function HomePage() {
  const { activeAccount } = useSession()
  const { goals, allocation, trackerState, setManual } = useSync()
  const { navigate } = useNavigation()
  if (!activeAccount) return null

  const goalList = LEGENDARY_SETS.map((set) => ({ set, progress: goals[set.id].progress }))
  const upcoming = nextSteps(goalList, NEXT_UP_LIMIT)
  // Steps in each goal's current phase that are still open: the ones that can be worked on now.
  const doableNow = goalList.reduce((total, { progress }) => {
    const phase = progress.phases[progress.currentPhaseIndex]
    return total + (phase?.results.filter(isOpen).length ?? 0)
  }, 0)
  const owned = expansions(activeAccount.access)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Welcome back, {firstName(activeAccount.name)}</h1>
          <p className="muted">
            {goalList.length} active goals · {doableNow} steps you can do today
          </p>
        </div>
        <div className="header-chips">
          <span className="chip chip--muted">Since {new Date(activeAccount.created).getFullYear()}</span>
          {owned.length === ALL_EXPANSIONS_COUNT ? (
            <span className="chip chip--muted">All {ALL_EXPANSIONS_COUNT} expansions</span>
          ) : (
            owned.map((key) => (
              <span key={key} className="chip chip--muted">
                {expansionName(key)}
              </span>
            ))
          )}
        </div>
      </header>

      <section aria-labelledby="next-up">
        <div className="section-head">
          <h2 id="next-up" className="section-label">
            Next up
          </h2>
          <button type="button" className="link-button" onClick={() => navigate({ name: 'goal', setId: trackerState.priority })}>
            All steps
          </button>
        </div>
        <div className="next-up-grid">
          {upcoming.map((next, index) => (
            <NextUpCard
              key={next.step.id}
              next={next}
              isFeatured={index === 0}
              onToggle={(stepId, isDone) => void setManual(stepId, isDone)}
            />
          ))}
        </div>
      </section>

      <div className="home-columns">
        <section aria-labelledby="goals-title" className="home-column">
          <h2 id="goals-title" className="section-label">
            Active goals
          </h2>
          {LEGENDARY_SETS.map((set) => (
            <GoalCard key={set.id} set={set} />
          ))}
          <button type="button" className="add-goal" disabled title="Soon: more goal types">
            <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add a goal
          </button>
        </section>

        <section aria-labelledby="gaps-title" className="home-column">
          <div className="section-head">
            <h2 id="gaps-title" className="section-label">
              Biggest gaps across goals
            </h2>
            <button type="button" className="link-button" onClick={() => navigate({ name: 'goal', setId: trackerState.priority })}>
              Shopping list
            </button>
          </div>
          <GapsList rows={biggestGaps(allocation, GAPS_LIMIT)} />
        </section>
      </div>
    </div>
  )
}
