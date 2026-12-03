import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { KillproofService } from '@main/killproof/killproof-service.ts'

export function registerKillproofHandlers(killproofService: KillproofService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.killproofProfile, 'killproof.me profile', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return killproofService.getProfile(accountId, { force })
  })
}
