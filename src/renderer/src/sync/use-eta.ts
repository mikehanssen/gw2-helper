import { useMemo } from 'react'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { estimateBoth } from '@shared/legendary/eta/estimate.ts'
import type { EtaPair } from '@shared/legendary/eta/estimate.ts'
import { collectNeeds } from '@shared/legendary/eta/needs.ts'
import { observedWeeklyRates } from '@shared/legendary/eta/rates.ts'
import { LEGENDARY_GOALS, findGoal } from '@shared/legendary/goals.ts'
import type { GoalId } from '@shared/legendary/tracker-types.ts'

/** Realistic and optimistic time remaining for one goal; shared by the goal aside and Home goal cards. */
export function useEta(goalId: GoalId): { pair: EtaPair; observed: Record<string, number> } {
  const { snapshot, allocation, history, prices, trackerState } = useSync()
  const observed = useMemo(() => observedWeeklyRates(history, LEGENDARY_GOALS), [history])
  const pair = useMemo(
    () =>
      estimateBoth(
        {
          needs: collectNeeds(findGoal(goalId), allocation[goalId] ?? [], snapshot),
          profile: trackerState.eta,
          prices,
          overrides: trackerState.eta.rateOverrides,
          now: new Date()
        },
        observed
      ),
    [goalId, allocation, snapshot, trackerState.eta, prices, observed]
  )
  return { pair, observed }
}
