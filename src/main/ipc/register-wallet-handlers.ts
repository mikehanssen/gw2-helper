import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { sessionExportInputSchema } from '@shared/session-transfer.ts'
import { walletSessionIdSchema } from '@shared/wallet-session.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { handleAccountId, handleAccountRead, handleAccountWrite } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { SessionTransferService } from '@main/wallet/session-transfer-service.ts'
import type { WalletSessionService } from '@main/wallet/wallet-session-service.ts'

const removeSessionInputSchema = z.object({ accountId: accountIdInputSchema, sessionId: walletSessionIdSchema })

interface WalletHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  walletService: WalletService
  walletSessionService: WalletSessionService
  sessionTransferService: SessionTransferService
}

export function registerWalletHandlers(
  { accountService, walletService, walletSessionService, sessionTransferService }: Readonly<WalletHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.walletOverview, 'wallet overview', (accountId, options) =>
    walletService.getOverview(accountId, options)
  )

  handleAccountId(handle, IPC_CHANNELS.walletSessions, 'wallet sessions', (accountId) =>
    walletSessionService.get(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.walletSessionStart,
    'start wallet session',
    accountIdInputSchema,
    async (accountId) =>
      walletSessionService.start(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.walletSessionPreview,
    'wallet session preview',
    accountReadInputSchema,
    async ({ accountId, force }) =>
      walletSessionService.preview(accountId, { force })
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.walletSessionStop,
    'stop wallet session',
    accountIdInputSchema,
    async (accountId) =>
      walletSessionService.stop(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.walletSessionDiscard,
    'discard wallet session',
    accountIdInputSchema,
    async (accountId) =>
      walletSessionService.discard(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.walletSessionRemove,
    'remove wallet session',
    removeSessionInputSchema,
    async ({ accountId, sessionId }) =>
      walletSessionService.remove(accountId, sessionId)
  )

  handle(IPC_CHANNELS.walletSessionsExport, 'export wallet sessions', (input) =>
    sessionTransferService.exportAll(sessionExportInputSchema.parse(input))
  )

  // Takes no input: the file is chosen in a main-process dialog and read here, never passed through the renderer.
  handle(IPC_CHANNELS.walletSessionsImport, 'import wallet sessions', () => sessionTransferService.importFile())
}
