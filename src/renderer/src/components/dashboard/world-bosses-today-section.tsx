import { useEffect } from 'react'
import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { useEventLoot } from '@renderer/event-timers/event-loot-context.tsx'
import { countdown } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { lootRewards } from '@shared/event-timers/event-loot.ts'
import type { LootReward } from '@shared/event-timers/event-loot.ts'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import { nextDailyReset } from '@shared/legendary/eta/reset.ts'

const REWARDS = lootRewards(EVENT_METAS)
const GROUPS: readonly { kind: LootReward['kind']; label: string }[] = [
  { kind: 'world-boss', label: 'World bosses' },
  { kind: 'map-chest', label: "Meta chests (Hero's Choice)" }
]

interface LootGroupProps {
  label: string
  rewards: readonly LootReward[]
  lootedIds: ReadonlySet<string>
}

function LootGroup({ label, rewards, lootedIds }: Readonly<LootGroupProps>) {
  const done = rewards.filter((reward) => lootedIds.has(reward.id)).length
  return (
    <li className="raids-wing">
      <span className="raids-wing-name">
        {label}{' '}
        <span className="faint small">
          {done} / {rewards.length}
        </span>
      </span>
      <ul className="raids-encounters">
        {rewards.map((reward) => {
          const isLooted = lootedIds.has(reward.id)
          return (
            <li key={reward.id} className={isLooted ? 'chip chip--done' : 'chip'}>
              {reward.name}
              <span className="visually-hidden">{isLooted ? ', looted today' : ', not looted'}</span>
            </li>
          )
        })}
      </ul>
    </li>
  )
}

export function WorldBossesTodaySection() {
  const { loot, lootedIds, requestLoad } = useEventLoot()
  const now = useNow()
  // The widget is only mounted while visible, so hidden it costs no API calls.
  useEffect(requestLoad, [requestLoad])

  return (
    <section aria-labelledby="world-bosses-today-title">
      <ResourceSectionHead
        titleId="world-bosses-today-title"
        title="World bosses today"
        fetchedAt={loot.data?.fetchedAt ?? null}
        isLoading={loot.isLoading}
        onRefresh={loot.refresh}
        now={now}
      />
      <LoadError subject="today's looted bosses and chests" error={loot.error} className="resource-error" />
      {loot.data ? (
        <div className="card raids-card">
          <div className="raids-card-head">
            <span className="raids-count">Daily loot</span>
            <span className="faint small">Resets in {countdown(nextDailyReset(now), now)}</span>
          </div>
          <ul className="raids-wings">
            {GROUPS.map(({ kind, label }) => (
              <LootGroup
                key={kind}
                label={label}
                rewards={REWARDS.filter((reward) => reward.kind === kind)}
                lootedIds={lootedIds}
              />
            ))}
          </ul>
        </div>
      ) : (
        !loot.error && (
          <div className="card raids-card" aria-busy="true">
            <Skeleton count={2} height={32} />
          </div>
        )
      )}
    </section>
  )
}
