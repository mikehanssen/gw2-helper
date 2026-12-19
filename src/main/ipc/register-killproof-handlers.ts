import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { KillproofService } from '@main/killproof/killproof-service.ts'

export function registerKillproofHandlers(killproofService: KillproofService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.killproofProfile, 'killproof.me profile', (accountId, options) =>
    killproofService.getProfile(accountId, options)
  )
}
