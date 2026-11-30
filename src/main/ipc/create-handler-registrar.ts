import { ipcMain } from 'electron'
import type { IpcMainInvokeEvent } from 'electron'
import { toIpcResult } from '@main/ipc/to-ipc-result.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

export type HandlerRegistrar = (channel: string, operation: string, run: (input: unknown) => Promise<unknown>) => void

/** Registers `ipcMain.handle` callbacks that reject untrusted senders and always return an `IpcResult`. */
export function createHandlerRegistrar(isTrustedSender: SenderValidator): HandlerRegistrar {
  return (channel, operation, run) => {
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, input: unknown) =>
      toIpcResult(operation, async () => {
        if (!isTrustedSender(event)) throw new Error(`Rejected IPC from untrusted sender on ${channel}`)
        return run(input)
      })
    )
  }
}
