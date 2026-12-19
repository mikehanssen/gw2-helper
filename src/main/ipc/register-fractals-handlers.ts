import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { DailyFractalsService } from '@main/fractals/daily-fractals-service.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerFractalsHandlers(dailyFractalsService: DailyFractalsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.fractalsDaily, 'daily fractals', (accountId, options) =>
    dailyFractalsService.getDaily(accountId, options)
  )
}
