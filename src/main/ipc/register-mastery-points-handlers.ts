import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MasteryPointsService } from '@main/mastery-points/mastery-points-service.ts'

export function registerMasteryPointsHandlers(masteryPointsService: MasteryPointsService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.masteryPoints, 'mastery points', (accountId, options) =>
    masteryPointsService.getOverview(accountId, options)
  )
}
