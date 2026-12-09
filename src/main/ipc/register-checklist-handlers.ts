import { z } from 'zod'
import { CHECKLIST_ITEMS, checklistIdSchema } from '@shared/dashboard-checklists.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { ChecklistRepository } from '@main/dashboard/checklist-repository.ts'
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const checklistInputSchema = z.object({ accountId: accountIdInputSchema, checklistId: checklistIdSchema })

const setDoneInputSchema = checklistInputSchema
  .extend({ item: z.string(), isDone: z.boolean() })
  .refine(({ checklistId, item }) => CHECKLIST_ITEMS[checklistId].includes(item), 'Unknown checklist item.')

interface ChecklistHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  checklistRepository: ChecklistRepository
}

export function registerChecklistHandlers(
  { accountService, checklistRepository }: Readonly<ChecklistHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.dashboardChecklist, 'dashboard checklist', (input) => {
    const { accountId, checklistId } = checklistInputSchema.parse(input)
    return checklistRepository.findByAccountId(accountId, checklistId)
  })

  handle(IPC_CHANNELS.dashboardSetChecklistItemDone, 'set checklist item done', async (input) => {
    const { accountId, ...change } = setDoneInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return checklistRepository.setDone(accountId, change)
  })
}
