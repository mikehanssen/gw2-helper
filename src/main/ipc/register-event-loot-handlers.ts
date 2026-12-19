import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { DailyLootService } from '@main/event-loot/daily-loot-service.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerEventLootHandlers(dailyLootService: DailyLootService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.eventLootDaily, 'daily world boss loot', (accountId, options) =>
    dailyLootService.getDaily(accountId, options)
  )
}
