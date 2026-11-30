import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { InventoryService } from '@main/inventory/inventory-service.ts'

const indexInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export function registerInventoryHandlers(inventoryService: InventoryService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.inventoryIndex, 'inventory index', (input) => {
    const { accountId, force } = indexInputSchema.parse(input)
    return inventoryService.getIndex(accountId, { force })
  })
}
