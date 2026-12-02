import { IPC_CHANNELS } from '@shared/ipc.ts'
import { wikiBoundsSchema, wikiPathSchema, wikiSearchQuerySchema, wikiUrlSchema } from '@shared/wiki.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { WikiContentService } from '@main/wiki/wiki-content-service.ts'
import type { WikiPanel } from '@main/wiki/wiki-panel.ts'

/** `getPanel` returns the current window's panel; it is null while no window exists (macOS). */
export function registerWikiHandlers(
  getPanel: () => WikiPanel | null,
  contentService: WikiContentService,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.wikiArticle, 'wiki article', (input) => contentService.getArticle(wikiPathSchema.parse(input)))
  handle(IPC_CHANNELS.wikiSearch, 'wiki search', (input) => contentService.search(wikiSearchQuerySchema.parse(input)))

  handle(IPC_CHANNELS.wikiOpen, 'wiki open', async (input) => {
    getPanel()?.open(wikiUrlSchema.parse(input))
    return null
  })
  handle(IPC_CHANNELS.wikiClose, 'wiki close', async () => {
    getPanel()?.close()
    return null
  })
  handle(IPC_CHANNELS.wikiSetBounds, 'wiki bounds', async (input) => {
    getPanel()?.setBounds(wikiBoundsSchema.parse(input))
    return null
  })
  handle(IPC_CHANNELS.wikiBack, 'wiki back', async () => {
    getPanel()?.back()
    return null
  })
  handle(IPC_CHANNELS.wikiForward, 'wiki forward', async () => {
    getPanel()?.forward()
    return null
  })
  handle(IPC_CHANNELS.wikiOpenInBrowser, 'wiki open in browser', async () => {
    getPanel()?.openInBrowser()
    return null
  })
}
