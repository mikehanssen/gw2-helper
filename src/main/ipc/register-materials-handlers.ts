import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MaterialStorageService } from '@main/materials/material-storage-service.ts'

export function registerMaterialsHandlers(materialStorageService: MaterialStorageService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.materialStorage, 'material storage', (input) =>
    materialStorageService.getStorage(accountIdInputSchema.parse(input))
  )
}
