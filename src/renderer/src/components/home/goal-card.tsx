import { Shield } from 'lucide-react'
import { formatWeeks } from '@renderer/components/goal/format.ts'
import { SegmentedBar } from '@renderer/components/ui/segmented-bar.tsx'
import type { SegmentState } from '@renderer/components/ui/segmented-bar.tsx'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { useEta } from '@renderer/sync/use-eta.ts'
import { pieceSlots } from '@shared/legendary/derived/piece-slots.ts'
import { shoppingList } from '@shared/legendary/derived/shopping-list.ts'
import { PIECES_PER_SET } from '@shared/legendary/tracker-types.ts'
import type { LegendarySet } from '@shared/legendary/tracker-types.ts'

const WEIGHT_LABELS = { light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const

export function GoalCard({ set }: Readonly<{ set: LegendarySet }>) {
  const { navigate } = useNavigation()
  const { snapshot, goals, allocation, trackerState } = useSync()
  const { pair } = useEta(set.id)
  const { progress } = goals[set.id]
  const weight = trackerState.weights[set.id]
  const slots = pieceSlots(set, weight, snapshot)
  const crafted = slots.filter((slot) => slot.status === 'in-armory').length
  const segments: SegmentState[] = slots.map((slot) =>
    slot.status === 'in-armory' ? 'full' : slot.partsOwned > 0 ? 'partial' : 'empty'
  )
  const biggestGap = shoppingList(allocation, set.id, 'missing')
    .flatMap((group) => group.rows)
    .sort((a, b) => b.missing - a.missing)[0]
  const phaseNumber = Math.min(progress.currentPhaseIndex + 1, progress.phases.length)

  return (
    <button type="button" className="card goal-card" onClick={() => navigate({ name: 'goal', setId: set.id })}>
      <div className="goal-card-head">
        <span className="goal-card-icon" aria-hidden="true">
          <Shield size={18} strokeWidth={2} />
        </span>
        <span className="goal-card-text">
          <span className="goal-card-name">
            {set.title} armor · {WEIGHT_LABELS[weight]}
          </span>
          <span className="muted small">
            {set.expansion} · {progress.done === 0 ? 'not started' : `${crafted} / ${PIECES_PER_SET} pieces in armory`}
          </span>
        </span>
        <span className="goal-card-percent">{progress.percentage}%</span>
      </div>
      <SegmentedBar segments={segments} label={`${set.title}: ${crafted} of ${PIECES_PER_SET} pieces in armory`} />
      <span className="goal-card-foot">
        <span>
          Phase {phaseNumber} of {progress.phases.length} · {progress.done} / {progress.total} steps
        </span>
        {biggestGap && <span>Biggest gap: {biggestGap.label}</span>}
      </span>
      {snapshot && !pair.realistic.isDone && (
        <span className="goal-card-eta">
          ≈ {formatWeeks(pair.realistic.calendarWeeks)} left · {pair.realistic.bottleneck}
        </span>
      )}
    </button>
  )
}
