import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountId } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { LegendaryArmoryService } from '@main/legendary-armory/legendary-armory-service.ts'

export function registerLegendaryArmoryHandlers(legendaryArmoryService: LegendaryArmoryService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountId(handle, IPC_CHANNELS.legendaryArmory, 'legendary armory', (accountId) =>
    legendaryArmoryService.getArmory(accountId)
  )
}
