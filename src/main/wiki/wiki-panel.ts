import { WebContentsView, session, shell } from 'electron'
import type { BrowserWindow, WebContents } from 'electron'
import { CLOSED_WIKI_STATE, classifyWikiPanelLink } from '@shared/wiki.ts'
import type { WikiBounds, WikiState } from '@shared/wiki.ts'

/** Separate, persistent session: wiki cookies never mix with the app, and the app's key never reaches the wiki. */
const WIKI_PARTITION = 'persist:wiki'
const PANEL_BACKGROUND = '#161920'

export interface WikiPanel {
  open: (url: string) => void
  close: () => void
  setBounds: (bounds: WikiBounds) => void
  back: () => void
  forward: () => void
  openInBrowser: () => void
  dispose: () => void
}

function lockToWiki(contents: WebContents, load: (url: string) => void): void {
  const route = (url: string): boolean => {
    const target = classifyWikiPanelLink(url)
    if (target === 'system-browser') void shell.openExternal(url)
    return target === 'wiki-panel'
  }
  contents.on('will-navigate', (event, url) => {
    if (!route(url)) event.preventDefault()
  })
  contents.on('will-redirect', (event, url) => {
    if (!route(url)) event.preventDefault()
  })
  // Links meant for a new tab open in the same panel when they stay on the wiki.
  contents.setWindowOpenHandler(({ url }) => {
    if (route(url)) load(url)
    return { action: 'deny' }
  })
}

/**
 * The wiki rendered in an isolated view docked into the main window. The renderer only draws the
 * panel chrome and reports where the view should sit; it never gets access to the wiki's contents.
 */
export function createWikiPanel(window: BrowserWindow, onState: (state: WikiState) => void): WikiPanel {
  let view: WebContentsView | null = null
  let isAttached = false

  const wikiSession = session.fromPartition(WIKI_PARTITION)
  wikiSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))

  function publish(): void {
    if (!view || !isAttached) {
      onState(CLOSED_WIKI_STATE)
      return
    }
    const contents = view.webContents
    onState({
      isOpen: true,
      url: contents.getURL() || null,
      title: contents.getTitle(),
      isLoading: contents.isLoading(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward()
    })
  }

  function ensureView(): WebContentsView {
    if (view) return view
    const created = new WebContentsView({
      webPreferences: {
        session: wikiSession,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true
      }
    })
    created.setBackgroundColor(PANEL_BACKGROUND)
    const contents = created.webContents
    lockToWiki(contents, (url) => void contents.loadURL(url))
    contents.on('did-navigate', publish)
    contents.on('did-navigate-in-page', publish)
    contents.on('page-title-updated', publish)
    contents.on('did-start-loading', publish)
    contents.on('did-stop-loading', publish)
    view = created
    return created
  }

  function detach(): void {
    if (view && isAttached) window.contentView.removeChildView(view)
    isAttached = false
  }

  return {
    open: (url) => {
      const panel = ensureView()
      if (!isAttached) {
        window.contentView.addChildView(panel)
        isAttached = true
      }
      void panel.webContents.loadURL(url)
      publish()
    },
    close: () => {
      detach()
      publish()
    },
    setBounds: (bounds) => {
      view?.setBounds(bounds)
    },
    back: () => {
      if (view?.webContents.navigationHistory.canGoBack()) view.webContents.navigationHistory.goBack()
    },
    forward: () => {
      if (view?.webContents.navigationHistory.canGoForward()) view.webContents.navigationHistory.goForward()
    },
    openInBrowser: () => {
      const url = view?.webContents.getURL()
      if (url && classifyWikiPanelLink(url) === 'wiki-panel') void shell.openExternal(url)
    },
    dispose: () => {
      detach()
      view?.webContents.close()
      view = null
    }
  }
}
