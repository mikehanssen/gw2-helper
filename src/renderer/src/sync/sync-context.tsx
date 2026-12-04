import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { goalProgress } from '@shared/legendary/derived/goal-progress.ts'
import type { GoalProgress } from '@shared/legendary/derived/goal-progress.ts'
import { allocateShared } from '@shared/legendary/eta/allocate.ts'
import type { Allocation } from '@shared/legendary/eta/allocate.ts'
import type { HistoryEntry } from '@shared/legendary/eta/rates.ts'
import type { EvaluationContext } from '@shared/legendary/evaluate.ts'
import { LEGENDARY_GOALS } from '@shared/legendary/goals.ts'
import { DEFAULT_TRACKER_STATE } from '@shared/legendary/tracker-types.ts'
import type {
  ArmorSetId,
  EtaSettings,
  GoalId,
  ProgressSnapshot,
  TrackerState,
  Weight
} from '@shared/legendary/tracker-types.ts'

export type SyncStatus = 'idle' | 'loading' | 'ok' | 'error'

export interface GoalData {
  context: EvaluationContext
  progress: GoalProgress
}

interface SyncContextValue {
  snapshot: ProgressSnapshot | null
  trackerState: TrackerState
  history: readonly HistoryEntry[]
  prices: Readonly<Record<string, number>>
  status: SyncStatus
  lastSyncedAt: Date | null
  /** Last failure of a sync or save; the UI keeps showing the last known data. */
  error: string | null
  allocation: Allocation
  goals: Readonly<Record<GoalId, GoalData>>
  /** True when the snapshot exists and the given endpoint answered. */
  isEndpointSynced: (endpoint: string) => boolean
  sync: () => void
  setManual: (stepId: string, isDone: boolean) => Promise<void>
  setWeight: (setId: ArmorSetId, weight: Weight) => Promise<void>
  setPriority: (goalId: GoalId) => Promise<void>
  setEtaSettings: (settings: EtaSettings) => Promise<void>
}

const SyncContext = createContext<SyncContextValue | null>(null)

function withManual(state: TrackerState, stepId: string, isDone: boolean): TrackerState {
  const others = state.manual.filter((id) => id !== stepId)
  return { ...state, manual: isDone ? [...others, stepId] : others }
}

function useTrackerState(accountId: string, onError: (message: string) => void) {
  const [trackerState, setTrackerState] = useState<TrackerState>(DEFAULT_TRACKER_STATE)

  useEffect(() => {
    let isCurrent = true
    window.gwHelper.tracker
      .getState(accountId)
      .then((result) => isCurrent && setTrackerState(unwrap(result)))
      .catch((caught: unknown) => isCurrent && onError(toErrorMessage(caught)))
    return () => {
      isCurrent = false
    }
  }, [accountId, onError])

  /**
   * Applies the change locally first, then replaces it with what the main process saved.
   * On failure the saved state is reloaded, which rolls back the optimistic change.
   */
  const save = useCallback(
    async (optimistic: (current: TrackerState) => TrackerState, persist: () => Promise<TrackerState>) => {
      setTrackerState(optimistic)
      try {
        setTrackerState(await persist())
      } catch (caught) {
        onError(toErrorMessage(caught))
        const reloaded = await window.gwHelper.tracker.getState(accountId)
        if (reloaded.success) setTrackerState(reloaded.data)
      }
    },
    [accountId, onError]
  )

  const tracker = window.gwHelper.tracker
  const setManual = useCallback(
    (stepId: string, isDone: boolean) =>
      save(
        (current) => withManual(current, stepId, isDone),
        async () => unwrap(await tracker.setManual({ accountId, stepId, isDone }))
      ),
    [accountId, save, tracker]
  )
  const setWeight = useCallback(
    (setId: ArmorSetId, weight: Weight) =>
      save(
        (current) => ({ ...current, weights: { ...current.weights, [setId]: weight } }),
        async () => unwrap(await tracker.setWeight({ accountId, setId, weight }))
      ),
    [accountId, save, tracker]
  )
  const setPriority = useCallback(
    (goalId: GoalId) =>
      save(
        (current) => ({ ...current, priority: goalId }),
        async () => unwrap(await tracker.setPriority({ accountId, goalId }))
      ),
    [accountId, save, tracker]
  )
  const setEtaSettings = useCallback(
    (settings: EtaSettings) =>
      save(
        (current) => ({ ...current, eta: settings }),
        async () => unwrap(await tracker.setEtaSettings({ accountId, settings }))
      ),
    [accountId, save, tracker]
  )

  return { trackerState, setManual, setWeight, setPriority, setEtaSettings }
}

/** One sync state per account, shared by the top bar, sidebar card and every page. Key it by account. */
export function SyncProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null)
  const [history, setHistory] = useState<readonly HistoryEntry[]>([])
  const [prices, setPrices] = useState<Readonly<Record<string, number>>>({})
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [syncCount, setSyncCount] = useState(0)
  const { trackerState, setManual, setWeight, setPriority, setEtaSettings } = useTrackerState(accountId, setError)

  useEffect(() => {
    let isCurrent = true
    setStatus('loading')
    setError(null)
    const { tracker } = window.gwHelper
    tracker
      .getSnapshot({ accountId, force: syncCount > 0 })
      .then(async (result) => {
        if (!isCurrent) return
        setSnapshot(unwrap(result))
        setStatus('ok')
        const loadedHistory = unwrap(await tracker.getHistory(accountId))
        if (isCurrent) setHistory(loadedHistory)
      })
      .catch((caught: unknown) => {
        if (!isCurrent) return
        setStatus('error')
        setError(toErrorMessage(caught))
      })
    // Prices are best-effort: without them tradables are simply shown as unpriced.
    tracker
      .getPrices()
      .then((result) => isCurrent && result.success && setPrices(result.data))
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [accountId, syncCount])

  const sync = useCallback(() => setSyncCount((count) => count + 1), [])

  const allocation = useMemo(
    () => allocateShared(LEGENDARY_GOALS, snapshot, trackerState.weights, trackerState.priority),
    [snapshot, trackerState.weights, trackerState.priority]
  )

  const goals = useMemo(() => {
    const manual = new Set(trackerState.manual)
    return Object.fromEntries(
      LEGENDARY_GOALS.map((goal) => {
        const weight = goal.kind === 'armor' ? trackerState.weights[goal.id] : undefined
        const context: EvaluationContext = { goal, weight, snapshot, manual }
        return [goal.id, { context, progress: goalProgress(context) }]
      })
    ) as Record<GoalId, GoalData>
  }, [snapshot, trackerState.manual, trackerState.weights])

  const isEndpointSynced = useCallback(
    (endpoint: string) => snapshot !== null && snapshot.endpoints[endpoint] === 'ok',
    [snapshot]
  )

  const value = useMemo<SyncContextValue>(
    () => ({
      snapshot,
      trackerState,
      history,
      prices,
      status,
      lastSyncedAt: snapshot ? new Date(snapshot.fetchedAt) : null,
      error,
      allocation,
      goals,
      isEndpointSynced,
      sync,
      setManual,
      setWeight,
      setPriority,
      setEtaSettings
    }),
    [
      snapshot,
      trackerState,
      history,
      prices,
      status,
      error,
      allocation,
      goals,
      isEndpointSynced,
      sync,
      setManual,
      setWeight,
      setPriority,
      setEtaSettings
    ]
  )

  return <SyncContext value={value}>{children}</SyncContext>
}

export function useSync(): SyncContextValue {
  const context = useContext(SyncContext)
  if (!context) throw new Error('useSync must be used inside <SyncProvider>')
  return context
}
