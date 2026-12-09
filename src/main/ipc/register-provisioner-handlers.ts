import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { ProvisionerTokensService } from '@main/provisioner/provisioner-tokens-service.ts'

const tokensInputSchema = z.object({ force: z.boolean() })

export function registerProvisionerHandlers(service: ProvisionerTokensService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.provisionerTokens, 'provisioner tokens', (input) => {
    const { force } = tokensInputSchema.parse(input)
    return service.getTokens({ force })
  })
}
