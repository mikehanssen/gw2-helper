import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { UpdateService } from '@main/updates/update-service.ts'

const includePrereleasesInputSchema = z.boolean()

export function registerUpdateHandlers(updateService: UpdateService, isTrustedSender: SenderValidator): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.updatesState, 'updates state', async () => updateService.getState())
  handle(IPC_CHANNELS.updatesCheck, 'updates check', () => updateService.check())
  handle(IPC_CHANNELS.updatesDownload, 'updates download', () => updateService.download())
  handle(IPC_CHANNELS.updatesInstall, 'updates install', async () => {
    updateService.install()
    return null
  })
  handle(IPC_CHANNELS.updatesSetIncludePrereleases, 'updates set include prereleases', (input) =>
    updateService.setIncludePrereleases(includePrereleasesInputSchema.parse(input))
  )
}
