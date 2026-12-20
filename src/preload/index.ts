import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { GwHelperApi } from '@shared/ipc.ts'
import type { EventReminderOpened } from '@shared/event-timers/event-reminders.ts'
import type { UpdateState } from '@shared/updates.ts'
import type { WikiState } from '@shared/wiki.ts'

/**
 * Subscribes to a main-process push channel. Only the payload crosses the bridge, never the IPC event
 * (it exposes `sender`).
 */
function subscribe<T>(channel: string): (listener: (payload: T) => void) => () => void {
  return (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: T) => listener(payload)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.removeListener(channel, handler)
  }
}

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
    setSlots: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetSlots, input),
    setPriority: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetPriority, input),
    setEtaSettings: (input) => ipcRenderer.invoke(IPC_CHANNELS.trackerSetEtaSettings, input),
    getHistory: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.trackerHistory, accountId),
    getPrices: () => ipcRenderer.invoke(IPC_CHANNELS.trackerPrices)
  },
  inventory: {
    getIndex: (input) => ipcRenderer.invoke(IPC_CHANNELS.inventoryIndex, input),
    getCleanupPlan: (input) => ipcRenderer.invoke(IPC_CHANNELS.inventoryCleanup, input)
  },
  wallet: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.walletOverview, input),
    getSessions: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.walletSessions, accountId),
    startSession: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionStart, accountId),
    getSessionPreview: (input) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionPreview, input),
    stopSession: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionStop, accountId),
    discardSession: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionDiscard, accountId),
    removeSession: (input) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionRemove, input),
    exportAllSessions: (input) => ipcRenderer.invoke(IPC_CHANNELS.walletSessionsExport, input),
    importSessions: () => ipcRenderer.invoke(IPC_CHANNELS.walletSessionsImport)
  },
  minis: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.minisOverview, input)
  },
  materials: {
    getStorage: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.materialStorage, accountId)
  },
  legendaryArmory: {
    get: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.legendaryArmory, accountId)
  },
  masteryPoints: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.masteryPoints, input)
  },
  bank: {
    getContents: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.bankContents, accountId)
  },
  prices: {
    getItemValues: (itemIds) => ipcRenderer.invoke(IPC_CHANNELS.pricesItemValues, itemIds)
  },
  wizardsVault: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.wizardsVaultOverview, input)
  },
  fractals: {
    getDaily: (input) => ipcRenderer.invoke(IPC_CHANNELS.fractalsDaily, input)
  },
  raids: {
    getWeekly: (input) => ipcRenderer.invoke(IPC_CHANNELS.raidsWeekly, input)
  },
  eventLoot: {
    getDaily: (input) => ipcRenderer.invoke(IPC_CHANNELS.eventLootDaily, input)
  },
  eventReminders: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.eventRemindersState),
    setEnabled: (isEnabled) => ipcRenderer.invoke(IPC_CHANNELS.eventRemindersSetEnabled, isEnabled),
    setLeadMinutes: (leadMinutes) => ipcRenderer.invoke(IPC_CHANNELS.eventRemindersSetLeadMinutes, leadMinutes),
    setReminded: (input) => ipcRenderer.invoke(IPC_CHANNELS.eventRemindersSetReminded, input),
    onOpened: subscribe<EventReminderOpened>(IPC_CHANNELS.eventRemindersOpened)
  },
  provisioner: {
    getTokens: (input) => ipcRenderer.invoke(IPC_CHANNELS.provisionerTokens, input)
  },
  killproof: {
    getProfile: (input) => ipcRenderer.invoke(IPC_CHANNELS.killproofProfile, input)
  },
  dashboard: {
    getPreferences: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.dashboardPreferences, accountId),
    setWidgetVisible: (input) => ipcRenderer.invoke(IPC_CHANNELS.dashboardSetWidgetVisible, input),
    getChecklist: (input) => ipcRenderer.invoke(IPC_CHANNELS.dashboardChecklist, input),
    setChecklistItemDone: (input) => ipcRenderer.invoke(IPC_CHANNELS.dashboardSetChecklistItemDone, input)
  },
  achievements: {
    getCatalog: (input) => ipcRenderer.invoke(IPC_CHANNELS.achievementsCatalog, input),
    getProgress: (input) => ipcRenderer.invoke(IPC_CHANNELS.achievementsProgress, input),
    getObjectiveNames: (achievementId) => ipcRenderer.invoke(IPC_CHANNELS.achievementsObjectiveNames, achievementId),
    getTracked: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.achievementsTracked, accountId),
    setTracked: (input) => ipcRenderer.invoke(IPC_CHANNELS.achievementsSetTracked, input)
  },
  characters: {
    getOverview: (input) => ipcRenderer.invoke(IPC_CHANNELS.charactersOverview, input),
    getDetail: (input) => ipcRenderer.invoke(IPC_CHANNELS.charactersDetail, input),
    getStoryJournal: (input) => ipcRenderer.invoke(IPC_CHANNELS.charactersStoryJournal, input),
    getMapCompletion: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.charactersMapCompletion, accountId),
    setMapCompleted: (input) => ipcRenderer.invoke(IPC_CHANNELS.charactersSetMapCompleted, input)
  },
  notes: {
    get: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.notesGet, accountId),
    set: (input) => ipcRenderer.invoke(IPC_CHANNELS.notesSet, input)
  },
  crafting: {
    searchItems: (query) => ipcRenderer.invoke(IPC_CHANNELS.craftingSearchItems, query),
    getState: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.craftingGetState, accountId),
    setState: (input) => ipcRenderer.invoke(IPC_CHANNELS.craftingSetState, input),
    calculate: (input) => ipcRenderer.invoke(IPC_CHANNELS.craftingCalculate, input),
    exportCsv: (input) => ipcRenderer.invoke(IPC_CHANNELS.craftingExportCsv, input)
  },
  wiki: {
    open: (url) => ipcRenderer.invoke(IPC_CHANNELS.wikiOpen, url),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.wikiClose),
    setBounds: (bounds) => ipcRenderer.invoke(IPC_CHANNELS.wikiSetBounds, bounds),
    back: () => ipcRenderer.invoke(IPC_CHANNELS.wikiBack),
    forward: () => ipcRenderer.invoke(IPC_CHANNELS.wikiForward),
    openInBrowser: () => ipcRenderer.invoke(IPC_CHANNELS.wikiOpenInBrowser),
    getArticle: (wikiPath) => ipcRenderer.invoke(IPC_CHANNELS.wikiArticle, wikiPath),
    search: (query) => ipcRenderer.invoke(IPC_CHANNELS.wikiSearch, query),
    onState: subscribe<WikiState>(IPC_CHANNELS.wikiState)
  },
  updates: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.updatesState),
    check: () => ipcRenderer.invoke(IPC_CHANNELS.updatesCheck),
    download: () => ipcRenderer.invoke(IPC_CHANNELS.updatesDownload),
    install: () => ipcRenderer.invoke(IPC_CHANNELS.updatesInstall),
    setIncludePrereleases: (includePrereleases) =>
      ipcRenderer.invoke(IPC_CHANNELS.updatesSetIncludePrereleases, includePrereleases),
    onState: subscribe<UpdateState>(IPC_CHANNELS.updatesChanged)
  },
  arcdps: {
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.arcdpsStatus),
    chooseFolder: (kind) => ipcRenderer.invoke(IPC_CHANNELS.arcdpsChooseFolder, kind),
    resetFolder: (kind) => ipcRenderer.invoke(IPC_CHANNELS.arcdpsResetFolder, kind),
    setLogging: (isEnabled) => ipcRenderer.invoke(IPC_CHANNELS.arcdpsSetLogging, isEnabled),
    setBosses: (input) => ipcRenderer.invoke(IPC_CHANNELS.arcdpsSetBosses, input)
  },
  combatLogs: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.combatLogsList),
    upload: (paths) => ipcRenderer.invoke(IPC_CHANNELS.combatLogsUpload, paths),
    getReport: (uploadId) => ipcRenderer.invoke(IPC_CHANNELS.combatLogsReport, uploadId),
    setSettings: (patch) => ipcRenderer.invoke(IPC_CHANNELS.combatLogsSetSettings, patch),
    onChanged: subscribe<void>(IPC_CHANNELS.combatLogsChanged)
  }
}

contextBridge.exposeInMainWorld('gwHelper', api)
