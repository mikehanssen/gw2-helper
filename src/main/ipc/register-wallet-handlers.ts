import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { walletSessionIdSchema } from '@shared/wallet-session.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, accountReadInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { WalletSessionService } from '@main/wallet/wallet-session-service.ts'

const removeSessionInputSchema = z.object({ accountId: accountIdInputSchema, sessionId: walletSessionIdSchema })

interface WalletHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  walletService: WalletService
  walletSessionService: WalletSessionService
}

export function registerWalletHandlers(
  { accountService, walletService, walletSessionService }: Readonly<WalletHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.walletOverview, 'wallet overview', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return walletService.getOverview(accountId, { force })
  })

  handle(IPC_CHANNELS.walletSessions, 'wallet sessions', (input) =>
    walletSessionService.get(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.walletSessionStart, 'start wallet session', async (input) => {
    const accountId = accountIdInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return walletSessionService.start(accountId)
  })

  handle(IPC_CHANNELS.walletSessionPreview, 'wallet session preview', async (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return walletSessionService.preview(accountId, { force })
  })

  handle(IPC_CHANNELS.walletSessionStop, 'stop wallet session', async (input) => {
    const accountId = accountIdInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return walletSessionService.stop(accountId)
  })

  handle(IPC_CHANNELS.walletSessionDiscard, 'discard wallet session', async (input) => {
    const accountId = accountIdInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return walletSessionService.discard(accountId)
  })

  handle(IPC_CHANNELS.walletSessionRemove, 'remove wallet session', async (input) => {
    const { accountId, sessionId } = removeSessionInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return walletSessionService.remove(accountId, sessionId)
  })
}
