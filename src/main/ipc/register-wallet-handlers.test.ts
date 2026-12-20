import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import { registerWalletHandlers } from '@main/ipc/register-wallet-handlers.ts'
import { buildWalletSession } from '@shared/session-test-fixtures.ts'
import type { WalletService } from '@main/wallet/wallet-service.ts'
import type { SessionTransferService } from '@main/wallet/session-transfer-service.ts'
import type { WalletSessionService } from '@main/wallet/wallet-session-service.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'
import { ipcHandlers as handlers } from '@main/test-ipc.ts'

vi.mock('electron', async () => (await import('@main/test-ipc.ts')).electronMock)

const ACCOUNT_ID = buildGw2Account().id

describe('registerWalletHandlers', () => {
  let sessionService: WalletSessionService
  let transferService: SessionTransferService

  beforeEach(() => {
    handlers.clear()
    sessionService = {
      get: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      start: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      checkpoint: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      preview: vi.fn(async () => {
        const { id: _id, startedAt: _startedAt, endedAt: _endedAt, ...result } = buildWalletSession()
        return { fetchedAt: '', ...result }
      }),
      stop: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      discard: vi.fn(async () => EMPTY_WALLET_SESSION_STATE),
      remove: vi.fn(async () => EMPTY_WALLET_SESSION_STATE)
    }
    const walletService: WalletService = { getOverview: vi.fn(), clear: vi.fn() }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerWalletHandlers
    >[0]['accountService']
    transferService = {
      exportAll: vi.fn(async () => ({ fileName: 'export.json', sessionCount: 2 })),
      importFile: vi.fn(async () => ({ fileName: 'export.json', added: 1, duplicates: 0, overLimit: 0, skippedAccounts: [] }))
    }
    registerWalletHandlers(
      { accountService, walletService, walletSessionService: sessionService, sessionTransferService: transferService },
      () => true
    )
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

  it('test_exportAllSessions_validInput_exportsWithFormatAndMode', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionsExport, { format: 'csv', mode: 'vendor' })).resolves.toEqual({
      success: true,
      data: { fileName: 'export.json', sessionCount: 2 },
      error: null
    })
    expect(transferService.exportAll).toHaveBeenCalledWith({ format: 'csv', mode: 'vendor' })
  })

  it('test_exportAllSessions_invalidFormat_failsWithoutExporting', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionsExport, { format: 'xml', mode: 'vendor' })).resolves.toMatchObject({
      success: false
    })
    expect(transferService.exportAll).not.toHaveBeenCalled()
  })

  it('test_importSessions_anyInput_importsChosenFile', async () => {
    await expect(invoke(IPC_CHANNELS.walletSessionsImport, { path: '/etc/passwd' })).resolves.toMatchObject({
      success: true,
      data: { added: 1 }
    })
    expect(transferService.importFile).toHaveBeenCalledWith()
  })
})
