import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { InventoryCleanupService } from '@main/inventory/inventory-cleanup-service.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'

interface InventoryHandlerDeps {
  inventoryService: InventoryService
  inventoryCleanupService: InventoryCleanupService
}

export function registerInventoryHandlers(
  { inventoryService, inventoryCleanupService }: Readonly<InventoryHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.inventoryIndex, 'inventory index', (accountId, options) =>
    inventoryService.getIndex(accountId, options)
  )

  handleAccountRead(handle, IPC_CHANNELS.inventoryCleanup, 'inventory cleanup', (accountId, options) =>
    inventoryCleanupService.getPlan(accountId, options)
  )
}
