import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MinisService } from '@main/minis/minis-service.ts'

export function registerMinisHandlers(minisService: MinisService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.minisOverview, 'miniatures overview', (accountId, options) =>
    minisService.getOverview(accountId, options)
  )
}
