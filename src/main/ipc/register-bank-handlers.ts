import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { BankService } from '@main/bank/bank-service.ts'
import { handleAccountId } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export function registerBankHandlers(bankService: BankService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountId(handle, IPC_CHANNELS.bankContents, 'bank contents', (accountId) => bankService.getContents(accountId))
}
