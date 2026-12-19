import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { handleAccountId } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const MAX_API_KEY_INPUT_LENGTH = 200

const apiKeyInputSchema = z.string().max(MAX_API_KEY_INPUT_LENGTH)
export function registerAccountHandlers(accountService: AccountService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.listAccounts, 'list', () => accountService.list())
  handle(IPC_CHANNELS.addAccount, 'add', (apiKey) => accountService.add(apiKeyInputSchema.parse(apiKey)))
  handle(IPC_CHANNELS.removeAccount, 'remove', async (accountId) => {
    await accountService.remove(accountIdInputSchema.parse(accountId))
    return null
  })
  handleAccountId(handle, IPC_CHANNELS.login, 'login', (accountId) => accountService.login(accountId))
}
