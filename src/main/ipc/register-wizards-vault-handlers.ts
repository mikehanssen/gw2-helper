import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WizardsVaultService } from '@main/wizards-vault/wizards-vault-service.ts'

export function registerWizardsVaultHandlers(
  wizardsVaultService: WizardsVaultService,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.wizardsVaultOverview, "wizard's vault overview", (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return wizardsVaultService.getOverview(accountId, { force })
  })
}
