import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { UpdateState } from '@shared/updates.ts'
import { registerUpdateHandlers } from '@main/ipc/register-update-handlers.ts'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import type { UpdateService } from '@main/updates/update-service.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const STATE: UpdateState = {
  status: 'up-to-date',
  currentVersion: '1.0.0',
  lastCheckedAt: null,
  includePrereleases: false,
  canAutoInstall: true
}

describe('registerUpdateHandlers', () => {
  let service: UpdateService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    isTrusted = true
    service = {
      getState: vi.fn(() => STATE),
      start: vi.fn(),
      stop: vi.fn(),
      check: vi.fn(async () => STATE),
      download: vi.fn(async () => STATE),
      install: vi.fn(),
      setIncludePrereleases: vi.fn(async (includePrereleases: boolean) => ({ ...STATE, includePrereleases }))
    }
    registerUpdateHandlers(service, () => isTrusted)
  })

  function invoke(channel: string, input?: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_state_returnsCurrentState', async () => {
    await expect(invoke(IPC_CHANNELS.updatesState)).resolves.toEqual({ success: true, data: STATE, error: null })
  })

  it('test_setIncludePrereleases_boolean_isApplied', async () => {
    await expect(invoke(IPC_CHANNELS.updatesSetIncludePrereleases, true)).resolves.toMatchObject({
      success: true,
      data: { includePrereleases: true }
    })
  })

  it('test_setIncludePrereleases_nonBoolean_isRejected', async () => {
    await expect(invoke(IPC_CHANNELS.updatesSetIncludePrereleases, 'yes')).resolves.toMatchObject({ success: false })
    expect(service.setIncludePrereleases).not.toHaveBeenCalled()
  })

  it('test_install_notReady_returnsServiceMessage', async () => {
    vi.mocked(service.install).mockImplementationOnce(() => {
      throw new UpdateError('The update is not ready to install yet.')
    })

    await expect(invoke(IPC_CHANNELS.updatesInstall)).resolves.toEqual({
      success: false,
      data: null,
      error: 'The update is not ready to install yet.'
    })
  })

  it('test_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke(IPC_CHANNELS.updatesCheck)).resolves.toMatchObject({ success: false })
    expect(service.check).not.toHaveBeenCalled()
  })
})
