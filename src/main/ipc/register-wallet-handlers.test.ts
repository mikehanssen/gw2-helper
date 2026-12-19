import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import { registerWalletHandlers } from '@main/ipc/register-wallet-handlers.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { WalletSessionService } from '@main/wallet/wallet-session-service.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id

describe('registerWalletHandlers', () => {
  let sessionService: WalletSessionService

  beforeEach(() => {
    handlers.clear()
    sessionService = {
      get: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      start: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      preview: vi.fn(async () => ({ fetchedAt: '', changes: [], itemChanges: null })),
      stop: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      discard: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      remove: vi.fn(async () => EMPTY_WALLET_SESSION_STATE)
    }
    const walletService: WalletService = { getOverview: vi.fn(), clear: vi.fn() }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerWalletHandlers
    >[0]['accountService']
    registerWalletHandlers({ accountService, walletService, walletSessionService: sessionService }, () => true)
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_startSession_knownAccount_startsSession', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionStart, ACCOUNT_ID)).resolves.toMatchObject({ success: true })
    expect(sessionService.start).toHaveBeenCalledWith(ACCOUNT_ID)
  })

  it('test_startSession_unknownAccount_failsWithoutStarting', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionStart, 'removed')).resolves.toMatchObject({ success: false })
    expect(sessionService.start).not.toHaveBeenCalled()
  })

  it('test_getSessionPreview_validInput_passesForce', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionPreview, { accountId: ACCOUNT_ID, force: true })).resolves.toMatchObject({
      success: true
    })
    expect(sessionService.preview).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
  })

  it('test_getSessionPreview_unknownAccount_failsWithoutPreviewing', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionPreview, { accountId: 'removed', force: false })).resolves.toMatchObject({
      success: false
    })
    expect(sessionService.preview).not.toHaveBeenCalled()
  })

  it('test_removeSession_missingSessionId_failsWithoutRemoving', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionRemove, { accountId: ACCOUNT_ID, sessionId: '' })).resolves.toMatchObject({
      success: false
    })
    expect(sessionService.remove).not.toHaveBeenCalled()
  })

  it('test_removeSession_validInput_removesSession', async () => {
    await invoke(IPC_CHANNELS.walletSessionRemove, { accountId: ACCOUNT_ID, sessionId: 's1' })

    expect(sessionService.remove).toHaveBeenCalledWith(ACCOUNT_ID, 's1')
  })
})
