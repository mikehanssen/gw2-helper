import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { itemIdsInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { ItemValueLoader } from '@main/prices/item-value-loader.ts'

/** Prices are public (no API key), so these handlers take item IDs rather than an account. */
export function registerPriceHandlers(loadItemValues: ItemValueLoader, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.pricesItemValues, 'item values', (input) =>
    loadItemValues([...new Set(itemIdsInputSchema.parse(input))])
  )
}
