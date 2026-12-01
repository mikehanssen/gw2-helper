import { z } from 'zod'
import { dashboardWidgetIdSchema, withWidgetVisibility } from '@shared/dashboard.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { AccountError } from '@main/accounts/account-service.ts'
import type { DashboardPreferencesRepository } from '@main/dashboard/dashboard-preferences-repository.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const setWidgetVisibleInputSchema = z.object({
  accountId: accountIdInputSchema,
  widgetId: dashboardWidgetIdSchema,
  isVisible: z.boolean()
})

interface DashboardHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  preferencesRepository: DashboardPreferencesRepository
}

export function registerDashboardHandlers(
  { accountService, preferencesRepository }: Readonly<DashboardHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.dashboardPreferences, 'dashboard preferences', (input) =>
    preferencesRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.dashboardSetWidgetVisible, 'dashboard set widget visible', async (input) => {
    const { accountId, widgetId, isVisible } = setWidgetVisibleInputSchema.parse(input)
    // Rejects IDs of removed accounts so the preferences file never gains orphaned entries.
    const accounts = await accountService.list()
    if (!accounts.some((account) => account.id === accountId)) throw new AccountError('Account not found.')
    return preferencesRepository.update(accountId, (preferences) =>
      withWidgetVisibility(preferences, widgetId, isVisible)
    )
  })
}
