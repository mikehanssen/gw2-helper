import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WizardsVaultService } from '@main/wizards-vault/wizards-vault-service.ts'

const overviewInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export function registerWizardsVaultHandlers(
  wizardsVaultService: WizardsVaultService,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.wizardsVaultOverview, "wizard's vault overview", (input) => {
    const { accountId, force } = overviewInputSchema.parse(input)
    return wizardsVaultService.getOverview(accountId, { force })
  })
}
