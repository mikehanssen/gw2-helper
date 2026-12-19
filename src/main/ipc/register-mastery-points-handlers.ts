import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MasteryPointsService } from '@main/mastery-points/mastery-points-service.ts'

export function registerMasteryPointsHandlers(masteryPointsService: MasteryPointsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.masteryPoints, 'mastery points', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return masteryPointsService.getOverview(accountId, { force })
  })
}
