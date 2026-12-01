import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { LegendaryArmoryService } from '@main/legendary-armory/legendary-armory-service.ts'

export function registerLegendaryArmoryHandlers(legendaryArmoryService: LegendaryArmoryService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.legendaryArmory, 'legendary armory', (input) =>
    legendaryArmoryService.getArmory(accountIdInputSchema.parse(input))
  )
}
