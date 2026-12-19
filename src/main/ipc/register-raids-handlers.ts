import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { WeeklyRaidsService } from '@main/raids/weekly-raids-service.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerRaidsHandlers(weeklyRaidsService: WeeklyRaidsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.raidsWeekly, 'weekly raids', (accountId, options) =>
    weeklyRaidsService.getWeekly(accountId, options)
  )
}
