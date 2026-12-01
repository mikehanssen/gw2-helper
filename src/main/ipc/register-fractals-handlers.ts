import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { DailyFractalsService } from '@main/fractals/daily-fractals-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const dailyInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export function registerFractalsHandlers(dailyFractalsService: DailyFractalsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.fractalsDaily, 'daily fractals', (input) => {
    const { accountId, force } = dailyInputSchema.parse(input)
    return dailyFractalsService.getDaily(accountId, { force })
  })
}
