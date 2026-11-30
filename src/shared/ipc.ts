import type { AccountSummary } from '@shared/account.ts'
import type { InventoryIndex } from '@shared/inventory.ts'
import type { MaterialStorage } from '@shared/materials.ts'
import type { HistoryEntry } from '@shared/legendary/eta/rates.ts'
import type { WalletOverview } from '@shared/wallet.ts'
import type { EtaSettings, ProgressSnapshot, SetId, TrackerState, Weight } from '@shared/legendary/tracker-types.ts'
import type { WikiBounds, WikiState } from '@shared/wiki.ts'

/** Envelope returned by every IPC call so the renderer handles errors uniformly. */
export type IpcResult<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string }

export const IPC_CHANNELS = {
  listAccounts: 'accounts:list',
  addAccount: 'accounts:add',
  removeAccount: 'accounts:remove',
  login: 'accounts:login',
  trackerSnapshot: 'tracker:snapshot',
  trackerState: 'tracker:state',
  trackerSetManual: 'tracker:setManual',
  trackerSetWeight: 'tracker:setWeight',
  trackerSetPriority: 'tracker:setPriority',
  trackerSetEtaSettings: 'tracker:setEtaSettings',
  trackerHistory: 'tracker:history',
  trackerPrices: 'tracker:prices',
  wikiOpen: 'wiki:open',
  wikiClose: 'wiki:close',
  wikiSetBounds: 'wiki:setBounds',
  wikiBack: 'wiki:back',
  wikiForward: 'wiki:forward',
  wikiOpenInBrowser: 'wiki:openInBrowser',
  /** Main → renderer push of the panel's navigation state. */
  wikiState: 'wiki:state',
  inventoryIndex: 'inventory:index',
  walletOverview: 'wallet:overview',
  materialStorage: 'materials:storage'
} as const

/** API exposed on `window.gwHelper` by the preload script. */
export interface GwHelperApi {
  /** Node's `process.platform`, used to name the OS keychain that protects API keys. */
  platform: string
  accounts: {
    list: () => Promise<IpcResult<AccountSummary[]>>
    add: (apiKey: string) => Promise<IpcResult<AccountSummary>>
    remove: (accountId: string) => Promise<IpcResult<null>>
    login: (accountId: string) => Promise<IpcResult<AccountSummary>>
  }
  tracker: {
    getSnapshot: (input: { accountId: string; force: boolean }) => Promise<IpcResult<ProgressSnapshot>>
    getState: (accountId: string) => Promise<IpcResult<TrackerState>>
    setManual: (input: { accountId: string; stepId: string; isDone: boolean }) => Promise<IpcResult<TrackerState>>
    setWeight: (input: { accountId: string; setId: SetId; weight: Weight }) => Promise<IpcResult<TrackerState>>
    setPriority: (input: { accountId: string; setId: SetId }) => Promise<IpcResult<TrackerState>>
    setEtaSettings: (input: { accountId: string; settings: EtaSettings }) => Promise<IpcResult<TrackerState>>
    getHistory: (accountId: string) => Promise<IpcResult<HistoryEntry[]>>
    /** Instant-buy Trading Post prices in copper, keyed by item ID. */
    getPrices: () => Promise<IpcResult<Record<string, number>>>
  }
  inventory: {
    /** Cached item index across characters, bank, shared slots and material storage; rebuilt when 15+ minutes old. */
    getIndex: (input: { accountId: string; force: boolean }) => Promise<IpcResult<InventoryIndex>>
  }
  wallet: {
    /** All currencies with the account's balances; cached for 5 minutes unless `force`. */
    getOverview: (input: { accountId: string; force: boolean }) => Promise<IpcResult<WalletOverview>>
  }
  materials: {
    /** Current material storage grouped by category, including empty slots. */
    getStorage: (accountId: string) => Promise<IpcResult<MaterialStorage>>
  }
  /** In-app wiki panel; only wiki.guildwars2.com URLs are accepted. */
  wiki: {
    open: (url: string) => Promise<IpcResult<null>>
    close: () => Promise<IpcResult<null>>
    setBounds: (bounds: WikiBounds) => Promise<IpcResult<null>>
    back: () => Promise<IpcResult<null>>
    forward: () => Promise<IpcResult<null>>
    openInBrowser: () => Promise<IpcResult<null>>
    /** Returns an unsubscribe function. */
    onState: (listener: (state: WikiState) => void) => () => void
  }
}
