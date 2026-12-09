import { z } from 'zod'
import {
  checklistIdSchema,
  checklistPeriodStart,
  checklistProgressForPeriod,
  checklistProgressSchema,
  withChecklistItemDone
} from '@shared/dashboard-checklists.ts'
import type { ChecklistId, ChecklistProgress } from '@shared/dashboard-checklists.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), z.partialRecord(checklistIdSchema, checklistProgressSchema))
})

type StoreFile = z.infer<typeof storeFileSchema>

export interface ChecklistRepository {
  /** The current period's ticks; empty after the checklist's reset or for accounts that never ticked one. */
  findByAccountId: (accountId: string, checklistId: ChecklistId) => Promise<ChecklistProgress>
  setDone: (
    accountId: string,
    input: Readonly<{ checklistId: ChecklistId; item: string; isDone: boolean }>
  ) => Promise<ChecklistProgress>
  delete: (accountId: string) => Promise<void>
}

export function createFileChecklistRepository(filePath: string, now: () => Date = () => new Date()): ChecklistRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Dashboard checklist store'
  })

  function current(file: StoreFile, accountId: string, checklistId: ChecklistId): ChecklistProgress {
    return checklistProgressForPeriod(file.accounts[accountId]?.[checklistId] ?? null, checklistPeriodStart(checklistId, now()))
  }

  return {
    findByAccountId: (accountId, checklistId) => store.exclusive(async (file) => current(file, accountId, checklistId)),

    setDone: (accountId, { checklistId, item, isDone }) =>
      store.exclusive(async (file, save) => {
        const next = withChecklistItemDone(current(file, accountId, checklistId), item, isDone)
        const account = { ...file.accounts[accountId], [checklistId]: next }
        await save({ ...file, accounts: { ...file.accounts, [accountId]: account } })
        return next
      }),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
