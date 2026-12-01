import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { BankService } from '@main/bank/bank-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerBankHandlers(bankService: BankService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.bankContents, 'bank contents', (input) =>
    bankService.getContents(accountIdInputSchema.parse(input))
  )
}
