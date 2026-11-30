import { ipcMain } from 'electron'
import type { IpcMainInvokeEvent } from 'electron'
import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { toIpcResult } from '@main/ipc/to-ipc-result.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const MAX_API_KEY_INPUT_LENGTH = 200
const MAX_ACCOUNT_ID_LENGTH = 100

const apiKeyInputSchema = z.string().max(MAX_API_KEY_INPUT_LENGTH)
const accountIdInputSchema = z.string().min(1).max(MAX_ACCOUNT_ID_LENGTH)

export function registerAccountHandlers(accountService: AccountService, isTrustedSender: SenderValidator): void {
  function handle(channel: string, operation: string, run: (input: unknown) => Promise<unknown>): void {
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, input: unknown) =>
      toIpcResult(operation, async () => {
        if (!isTrustedSender(event)) throw new Error(`Rejected IPC from untrusted sender on ${channel}`)
        return run(input)
      })
    )
  }

  handle(IPC_CHANNELS.listAccounts, 'list', () => accountService.list())
  handle(IPC_CHANNELS.addAccount, 'add', (apiKey) => accountService.add(apiKeyInputSchema.parse(apiKey)))
  handle(IPC_CHANNELS.removeAccount, 'remove', async (accountId) => {
    await accountService.remove(accountIdInputSchema.parse(accountId))
    return null
  })
  handle(IPC_CHANNELS.login, 'login', (accountId) => accountService.login(accountIdInputSchema.parse(accountId)))
}
