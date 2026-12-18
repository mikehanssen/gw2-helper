import { EnvoyRaidBossesCard } from '@renderer/components/goal/envoy-raid-bosses-card.tsx'
import { GoalPlan } from '@renderer/components/goal/goal-plan.tsx'
import { PieceSlotGrid } from '@renderer/components/goal/piece-slot-grid.tsx'
import { ShoppingList } from '@renderer/components/goal/shopping-list.tsx'
import { TimeRemainingCard } from '@renderer/components/goal/time-remaining-card.tsx'
import { TrinketComponentRow } from '@renderer/components/goal/trinket-component-row.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { pieceSlots } from '@shared/legendary/derived/piece-slots.ts'
import { trinketComponents } from '@shared/legendary/derived/trinket-components.ts'
import { isGoalOwned } from '@shared/legendary/evaluate.ts'
import { findGoal } from '@shared/legendary/goals.ts'
import { SLOTS } from '@shared/legendary/tracker-types.ts'
import type {
  GoalId,
  LegendarySet,
  LegendaryTrinket,
  MountGoal,
  Slot,
  TrinketType,
  Weight
} from '@shared/legendary/tracker-types.ts'

const WEIGHT_OPTIONS: readonly { value: Weight; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' }
]

const TRINKET_TYPE_LABELS: Readonly<Record<TrinketType, string>> = {
  accessory: 'Accessory',
  ring: 'Ring',
  amulet: 'Amulet'
}

function Formula({ lead, parts }: Readonly<{ lead: string; parts: readonly { id: string; label: string }[] }>) {
  return (
    <div className="formula" aria-label={lead}>
      <span>{lead}</span>
      {parts.map((part, index) => (
        <span key={part.id} className="formula-part">
          {index > 0 && <span aria-hidden="true">+</span>}
          <span className="chip">{part.label}</span>
        </span>
      ))}
    </div>
  )
}

function ArmorGoalView({ set }: Readonly<{ set: LegendarySet }>) {
  const { snapshot, allocation, goalAllocation, prices, trackerState, setWeight, setSlots } = useSync()
  const weight = trackerState.weights[set.id]
  const tracked = trackerState.slots[set.id]
  const slots = pieceSlots(set, weight, snapshot, tracked)
  const piecesLeft = slots.filter((slot) => slot.status === 'ready' || slot.status === 'gifts').length

  const handleTrackedChange = (slot: Slot, isTracked: boolean) => {
    // Rebuilt from SLOTS so the stored order stays helm → boots.
    const next = SLOTS.filter((candidate) => (candidate === slot ? isTracked : tracked.includes(candidate)))
    void setSlots(set.id, next)
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">{set.title} armor</h1>
          <p className="muted">{set.description}</p>
        </div>
        <SegmentedControl
          label="Weight"
          options={WEIGHT_OPTIONS}
          value={weight}
          onChange={(value) => void setWeight(set.id, value)}
        />
      </header>

      <Formula lead="Each piece =" parts={set.pieceRecipe} />
      <PieceSlotGrid slots={slots} onTrackedChange={handleTrackedChange} />

      <div className="goal-columns">
        <GoalPlan goal={set} />
        <aside className="goal-aside">
          <TimeRemainingCard goalId={set.id} />
          {set.id === 'perfected-envoy' && <EnvoyRaidBossesCard />}
          <ShoppingList
            goalId={set.id}
            allocation={allocation}
            goalAllocation={goalAllocation}
            remainingLabel={`${piecesLeft} pieces left`}
            prices={prices}
          />
        </aside>
      </div>
    </div>
  )
}

function TrinketGoalView({ trinket }: Readonly<{ trinket: LegendaryTrinket }>) {
  const { snapshot, allocation, goalAllocation, prices } = useSync()
  const isCrafted = snapshot?.legendaries.includes(trinket.itemId) ?? false
  const { acquisition } = trinket

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">{trinket.title}</h1>
          <p className="muted">{trinket.description}</p>
        </div>
        <div className="header-chips">
          <span className="chip chip--muted">{TRINKET_TYPE_LABELS[trinket.trinketType]}</span>
          <span className="chip chip--muted">{trinket.expansion}</span>
          {isCrafted && <span className="badge badge--done">In armory</span>}
        </div>
      </header>

      {acquisition.kind === 'mystic-forge' ? (
        <>
          <Formula lead="Mystic Forge =" parts={trinket.components} />
          <TrinketComponentRow components={trinketComponents(trinket, snapshot)} />
        </>
      ) : (
        <div className="formula">
          <span>{acquisition.kind === 'vendor' ? 'Bought from' : 'Reward from'}</span>
          <span className="chip">{acquisition.label}</span>
        </div>
      )}

      <div className="goal-columns">
        <GoalPlan goal={trinket} />
        <aside className="goal-aside">
          <TimeRemainingCard goalId={trinket.id} />
          <ShoppingList
            goalId={trinket.id}
            allocation={allocation}
            goalAllocation={goalAllocation}
            prices={prices}
          />
        </aside>
      </div>
    </div>
  )
}

function MountGoalView({ mount }: Readonly<{ mount: MountGoal }>) {
  const { snapshot, allocation, goalAllocation, prices } = useSync()
  const isUnlocked = isGoalOwned(mount, undefined, snapshot)

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">{mount.title}</h1>
          <p className="muted">{mount.description}</p>
        </div>
        <div className="header-chips">
          <span className="chip chip--muted">Mount</span>
          <span className="chip chip--muted">{mount.expansion}</span>
          {isUnlocked && <span className="badge badge--done">Unlocked</span>}
        </div>
      </header>

      <p className="muted">{mount.summary}</p>

      <div className="goal-columns">
        <GoalPlan goal={mount} />
        <aside className="goal-aside">
          <TimeRemainingCard goalId={mount.id} />
          <ShoppingList goalId={mount.id} allocation={allocation} goalAllocation={goalAllocation} prices={prices} />
        </aside>
      </div>
    </div>
  )
}

export function GoalPage({ goalId }: Readonly<{ goalId: GoalId }>) {
  const goal = findGoal(goalId)
  switch (goal.kind) {
    case 'armor':
      return <ArmorGoalView set={goal} />
    case 'trinket':
      return <TrinketGoalView trinket={goal} />
    case 'mount':
      return <MountGoalView mount={goal} />
  }
}
