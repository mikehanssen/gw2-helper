import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'

const overviewInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export function registerWalletHandlers(walletService: WalletService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.walletOverview, 'wallet overview', (input) => {
    const { accountId, force } = overviewInputSchema.parse(input)
    return walletService.getOverview(accountId, { force })
  })
}
