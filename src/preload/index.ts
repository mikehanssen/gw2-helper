import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { GwHelperApi } from '@shared/ipc.ts'

const api: GwHelperApi = {
  accounts: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listAccounts),
    add: (apiKey) => ipcRenderer.invoke(IPC_CHANNELS.addAccount, apiKey),
    remove: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.removeAccount, accountId),
    login: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.login, accountId)
  }
}

contextBridge.exposeInMainWorld('gwHelper', api)
