import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { GwHelperApi } from '@shared/ipc.ts'
import type { WikiState } from '@shared/wiki.ts'

const api: GwHelperApi = {
  platform: process.platform,
  accounts: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listAccounts),
    add: (apiKey) => ipcRenderer.invoke(IPC_CHANNELS.addAccount, apiKey),
    remove: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.removeAccount, accountId),
    login: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.login, accountId)
  },
  tracker: {
    getSnapshot: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSnapshot, input),
    getState: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.trackerState, accountId),
    setManual: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetManual, input),
    setWeight: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetWeight, input),
    setPriority: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetPriority, input),
    setEtaSettings: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetEtaSettings, input),
    getHistory: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.trackerHistory, accountId),
    getPrices: () => ipcRenderer.invoke(IPC_CHANNELS.trackerPrices)
  },
  inventory: {
    getIndex: (input) => ipcRenderer.invoke(IPC_CHANNELS.inventoryIndex, input)
  },
  wallet: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.walletOverview, input)
  },
  materials: {
    getStorage: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.materialStorage, accountId)
  },
  wiki: {
    open: (url) => ipcRenderer.invoke(IPC_CHANNELS.wikiOpen, url),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.wikiClose),
    setBounds: (bounds) => ipcRenderer.invoke(IPC_CHANNELS.wikiSetBounds, bounds),
    back: () => ipcRenderer.invoke(IPC_CHANNELS.wikiBack),
    forward: () => ipcRenderer.invoke(IPC_CHANNELS.wikiForward),
    openInBrowser: () => ipcRenderer.invoke(IPC_CHANNELS.wikiOpenInBrowser),
    onState: (listener) => {
      // Only the state object crosses the bridge, never the IPC event (it exposes `sender`).
      const handler = (_event: Electron.IpcRendererEvent, state: WikiState) => listener(state)
      ipcRenderer.on(IPC_CHANNELS.wikiState, handler)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.wikiState, handler)
    }
  }
}

contextBridge.exposeInMainWorld('gwHelper', api)
