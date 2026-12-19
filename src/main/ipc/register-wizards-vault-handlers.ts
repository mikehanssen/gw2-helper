import { IPC_CHANNELS } from '@shared/ipc.ts'
import { handleAccountRead } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WizardsVaultService } from '@main/wizards-vault/wizards-vault-service.ts'

export function registerWizardsVaultHandlers(
  wizardsVaultService: WizardsVaultService,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.wizardsVaultOverview, "wizard's vault overview", (accountId, options) =>
    wizardsVaultService.getOverview(accountId, options)
  )
}
