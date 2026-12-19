import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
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

  handle(IPC_CHANNELS.inventoryIndex, 'inventory index', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return inventoryService.getIndex(accountId, { force })
  })

  handle(IPC_CHANNELS.inventoryCleanup, 'inventory cleanup', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return inventoryCleanupService.getPlan(accountId, { force })
  })
}
