import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountId } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MaterialStorageService } from '@main/materials/material-storage-service.ts'

export function registerMaterialsHandlers(materialStorageService: MaterialStorageService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountId(handle, IPC_CHANNELS.materialStorage, 'material storage', (accountId) =>
    materialStorageService.getStorage(accountId)
  )
}
