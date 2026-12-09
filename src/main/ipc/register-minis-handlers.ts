import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { MinisService } from '@main/minis/minis-service.ts'

export function registerMinisHandlers(minisService: MinisService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.minisOverview, 'miniatures overview', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return minisService.getOverview(accountId, { force })
  })
}
