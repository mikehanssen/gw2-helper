import { useCallback, useState } from 'react'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { withChecklistItemDone } from '@shared/dashboard-checklists.ts'
import type { ChecklistId, ChecklistProgress } from '@shared/dashboard-checklists.ts'

export interface ChecklistState {
  done: ReadonlySet<string>
  error: string | null
  setDone: (item: string, isDone: boolean) => void
}

/** A widget's hand-ticked items with optimistic updates; a failed save rolls back and reports the error. */
export function useChecklist(accountId: string, checklistId: ChecklistId, isEnabled: boolean): ChecklistState {
  // Stable per checklist, which is what `useAccountResource` needs to avoid refetching every render.
  const fetcher = useCallback<AccountResourceFetcher<ChecklistProgress>>(
    ({ accountId: id }) => window.gwHelper.dashboard.getChecklist({ accountId: id, checklistId }),
    [checklistId]
  )
  const resource = useAccountResource(accountId, isEnabled, fetcher)
  // Tagged with its account so a switch never shows another account's ticks.
  const [saved, setSaved] = useState<{ accountId: string; data: ChecklistProgress } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  // A poll after reset returns a new period, which must win over ticks saved in the previous one.
  const isSavedCurrent =
    saved?.accountId === accountId && (!resource.data || saved.data.periodStart === resource.data.periodStart)
  const progress = isSavedCurrent ? saved.data : resource.data

  const setDone = useCallback(
    (item: string, isDone: boolean) => {
      if (!progress) return
      setSaved({ accountId, data: withChecklistItemDone(progress, item, isDone) })
      setSaveError(null)
      window.gwHelper.dashboard
        .setChecklistItemDone({ accountId, checklistId, item, isDone })
        .then((result) => setSaved({ accountId, data: unwrap(result) }))
        .catch((caught: unknown) => {
          setSaved({ accountId, data: progress })
          setSaveError(toErrorMessage(caught))
        })
    },
    [accountId, checklistId, progress]
  )

  return { done: new Set(progress?.done ?? []), error: saveError ?? resource.error, setDone }
}
