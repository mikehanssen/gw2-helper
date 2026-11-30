import { useMemo } from 'react'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { estimateBoth } from '@shared/legendary/eta/estimate.ts'
import type { EtaPair } from '@shared/legendary/eta/estimate.ts'
import { collectNeeds } from '@shared/legendary/eta/needs.ts'
import { observedWeeklyRates } from '@shared/legendary/eta/rates.ts'
import { LEGENDARY_SETS, findSet } from '@shared/legendary/sets/index.ts'
import type { SetId } from '@shared/legendary/tracker-types.ts'

/** Realistic and optimistic time remaining for one set; shared by the goal aside and Home goal cards. */
export function useEta(setId: SetId): { pair: EtaPair; observed: Record<string, number> } {
  const { snapshot, allocation, history, prices, trackerState } = useSync()
  const observed = useMemo(() => observedWeeklyRates(history, LEGENDARY_SETS), [history])
  const pair = useMemo(
    () =>
      estimateBoth(
        {
          needs: collectNeeds(findSet(setId), allocation[setId], snapshot),
          profile: trackerState.eta,
          prices,
          overrides: trackerState.eta.rateOverrides,
          now: new Date()
        },
        observed
      ),
    [setId, allocation, snapshot, trackerState.eta, prices, observed]
  )
  return { pair, observed }
}
