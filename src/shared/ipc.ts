import type { AccountSummary } from '@shared/account.ts'

/** Envelope returned by every IPC call so the renderer handles errors uniformly. */
export type IpcResult<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string }

export const IPC_CHANNELS = {
  listAccounts: 'accounts:list',
  addAccount: 'accounts:add',
  removeAccount: 'accounts:remove',
  login: 'accounts:login'
} as const

/** API exposed on `window.gwHelper` by the preload script. */
export interface GwHelperApi {
  accounts: {
    list: () => Promise<IpcResult<AccountSummary[]>>
    add: (apiKey: string) => Promise<IpcResult<AccountSummary>>
    remove: (accountId: string) => Promise<IpcResult<null>>
    login: (accountId: string) => Promise<IpcResult<AccountSummary>>
  }
}
