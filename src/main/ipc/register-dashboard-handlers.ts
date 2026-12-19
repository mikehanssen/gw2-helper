import { z } from 'zod'
import { dashboardWidgetIdSchema, withWidgetVisibility } from '@shared/dashboard.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { DashboardPreferencesRepository } from '@main/dashboard/dashboard-preferences-repository.ts'
import { handleAccountId, handleAccountWrite } from '@main/ipc/account-handlers.ts'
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

  handleAccountId(handle, IPC_CHANNELS.dashboardPreferences, 'dashboard preferences', (accountId) =>
    preferencesRepository.findByAccountId(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.dashboardSetWidgetVisible,
    'dashboard set widget visible',
    setWidgetVisibleInputSchema,
    async ({ accountId, widgetId, isVisible }) => {
      return preferencesRepository.update(accountId, (preferences) =>
        withWidgetVisibility(preferences, widgetId, isVisible)
      )
    }
  )
}
