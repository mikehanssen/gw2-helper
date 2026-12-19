import type { IpcMainInvokeEvent } from 'electron'
import type { IpcResult } from '@shared/ipc.ts'

export type IpcHandler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

/** Handlers registered through the mocked `ipcMain.handle`, by channel. Clear it in `beforeEach`. */
export const ipcHandlers = new Map<string, IpcHandler>()

/**
 * Stand-in for the `electron` module in handler tests. `vi.mock` is hoisted per file, so each test still declares
 * `vi.mock('electron', async () => (await import('@main/test-ipc.ts')).electronMock)`.
 */
export const electronMock = {
  ipcMain: { handle: (channel: string, handler: IpcHandler) => ipcHandlers.set(channel, handler) }
}
