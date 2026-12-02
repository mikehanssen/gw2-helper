import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { registerWikiHandlers } from '@main/ipc/register-wiki-handlers.ts'
import type { WikiContentService } from '@main/wiki/wiki-content-service.ts'
import { WikiContentError } from '@main/wiki/wiki-content-service.ts'
import type { WikiPanel } from '@main/wiki/wiki-panel.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

function buildPanel(): WikiPanel {
  return {
    open: vi.fn(),
    close: vi.fn(),
    setBounds: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    openInBrowser: vi.fn(),
    dispose: vi.fn()
  }
}

describe('registerWikiHandlers', () => {
  let panel: WikiPanel
  let content: WikiContentService
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    panel = buildPanel()
    isTrusted = true
    content = {
      getArticle: vi.fn(async (path: string) => ({ title: path, html: '<p>Hi</p>' })),
      search: vi.fn(async (query: string) => [{ title: query, path: query, snippet: '' }])
    }
    registerWikiHandlers(() => panel, content, () => isTrusted)
  })

  function invoke(channel: string, input?: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_open_wikiUrl_opensPanel', async () => {
    const url = 'https://wiki.guildwars2.com/wiki/Obsidian_armor'

    await expect(invoke(IPC_CHANNELS.wikiOpen, url)).resolves.toMatchObject({ success: true })
    expect(panel.open).toHaveBeenCalledWith(url)
  })

  it('test_open_nonWikiUrl_isRejectedWithoutLoading', async () => {
    await expect(invoke(IPC_CHANNELS.wikiOpen, 'https://evil.example/phish')).resolves.toMatchObject({ success: false })
    expect(panel.open).not.toHaveBeenCalled()
  })

  it('test_setBounds_invalid_isRejected', async () => {
    await expect(invoke(IPC_CHANNELS.wikiSetBounds, { x: -5, y: 0, width: 10, height: 10 })).resolves.toMatchObject({
      success: false
    })
    expect(panel.setBounds).not.toHaveBeenCalled()
  })

  it('test_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke(IPC_CHANNELS.wikiClose)).resolves.toMatchObject({ success: false })
    expect(panel.close).not.toHaveBeenCalled()
  })

  it('test_noWindow_isANoOp', async () => {
    handlers.clear()
    registerWikiHandlers(() => null, content, () => true)

    await expect(invoke(IPC_CHANNELS.wikiBack)).resolves.toMatchObject({ success: true })
  })

  it('test_article_validPath_returnsArticle', async () => {
    await expect(invoke(IPC_CHANNELS.wikiArticle, 'Recipe:_Legendary_Obsidian_Armor')).resolves.toEqual({
      success: true,
      data: { title: 'Recipe:_Legendary_Obsidian_Armor', html: '<p>Hi</p>' },
      error: null
    })
  })

  it('test_article_urlOrQuery_isRejectedWithoutFetching', async () => {
    for (const input of ['https://evil.example/x', 'Gift of Blood', 'Page?action=raw', 42]) {
      await expect(invoke(IPC_CHANNELS.wikiArticle, input)).resolves.toMatchObject({ success: false })
    }
    expect(content.getArticle).not.toHaveBeenCalled()
  })

  it('test_article_contentError_passesOwnMessage', async () => {
    content.getArticle = vi.fn(async () => {
      throw new WikiContentError('This page does not exist on the wiki.')
    })

    await expect(invoke(IPC_CHANNELS.wikiArticle, 'Missing')).resolves.toMatchObject({
      success: false,
      error: 'This page does not exist on the wiki.'
    })
  })

  it('test_search_validQuery_isTrimmedAndSearched', async () => {
    await expect(invoke(IPC_CHANNELS.wikiSearch, '  mystic coin ')).resolves.toMatchObject({ success: true })
    expect(content.search).toHaveBeenCalledWith('mystic coin')
  })

  it('test_search_tooShortOrNotText_isRejectedWithoutFetching', async () => {
    for (const input of ['a', '   ', 'x'.repeat(101), 42, null]) {
      await expect(invoke(IPC_CHANNELS.wikiSearch, input)).resolves.toMatchObject({ success: false })
    }
    expect(content.search).not.toHaveBeenCalled()
  })
})
