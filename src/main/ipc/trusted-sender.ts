import { pathToFileURL } from 'node:url'
import type { IpcMainInvokeEvent } from 'electron'

export type SenderValidator = (event: IpcMainInvokeEvent) => boolean

/** Only accept IPC from our own renderer (dev server origin or the bundled index.html). */
export function createSenderValidator(rendererIndexPath: string, devServerUrl: string | null): SenderValidator {
  const bundledUrl = pathToFileURL(rendererIndexPath).href
  const devOrigin = devServerUrl ? new URL(devServerUrl).origin : null

  return (event) => {
    const frameUrl = event.senderFrame?.url
    if (!frameUrl) return false
    if (frameUrl === bundledUrl) return true
    return devOrigin !== null && URL.canParse(frameUrl) && new URL(frameUrl).origin === devOrigin
  }
}
