import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { WeeklyRaidsService } from '@main/raids/weekly-raids-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const weeklyInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export function registerRaidsHandlers(weeklyRaidsService: WeeklyRaidsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.raidsWeekly, 'weekly raids', (input) => {
    const { accountId, force } = weeklyInputSchema.parse(input)
    return weeklyRaidsService.getWeekly(accountId, { force })
  })
}
