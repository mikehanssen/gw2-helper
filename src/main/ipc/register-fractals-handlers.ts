import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { DailyFractalsService } from '@main/fractals/daily-fractals-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerFractalsHandlers(dailyFractalsService: DailyFractalsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.fractalsDaily, 'daily fractals', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return dailyFractalsService.getDaily(accountId, { force })
  })
}
