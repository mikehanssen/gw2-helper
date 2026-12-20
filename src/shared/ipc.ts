import type { AccountSession, AccountSummary } from '@shared/account.ts'
import type { AccountReadInput } from '@shared/ipc-inputs.ts'
import type { ArcdpsStatus, CapturedBossLists, FolderKind } from '@shared/arcdps/arcdps-status.ts'
import type { CombatLogList, CombatLogSettings, EncounterSummary } from '@shared/combat-logs.ts'
import type {
  AchievementCatalogResponse,
  AchievementProgress,
  ObjectiveNames,
  TrackedAchievements
} from '@shared/achievements.ts'
import type { BankContents } from '@shared/bank.ts'
import type { CharacterDetail, CharacterOverview, StoryJournal } from '@shared/characters.ts'
import type { DailyFractals } from '@shared/fractals.ts'
import type { WeeklyRaids } from '@shared/raids.ts'
import type { DailyLoot } from '@shared/event-timers/event-loot.ts'
import type { EventReminderOpened, EventReminderState } from '@shared/event-timers/event-reminders.ts'
import type { ProvisionerTokens } from '@shared/provisioner-tokens.ts'
import type { KillproofProfile } from '@shared/killproof.ts'
import type { DashboardPreferences, DashboardWidgetId } from '@shared/dashboard.ts'
import type { ChecklistId, ChecklistProgress } from '@shared/dashboard-checklists.ts'
import type { InventoryIndex } from '@shared/inventory.ts'
import type { CleanupPlan } from '@shared/inventory-cleanup.ts'
import type { LegendaryArmory } from '@shared/legendary-armory.ts'
import type { MasteryPointsOverview } from '@shared/mastery-points.ts'
import type { ItemValues } from '@shared/loot-value.ts'
import type { MaterialStorage } from '@shared/materials.ts'
import type { HistoryEntry } from '@shared/legendary/eta/rates.ts'
import type { MiniOverview } from '@shared/minis.ts'
import type { WalletOverview } from '@shared/wallet.ts'
import type { SessionExportInput, SessionExportResult, SessionImportResult } from '@shared/session-transfer.ts'
import type { WalletSessionPreview, WalletSessionState } from '@shared/wallet-session.ts'
import type { WizardsVaultOverview } from '@shared/wizards-vault.ts'
import type {
  ArmorSetId,
  EtaSettings,
  GoalId,
  ProgressSnapshot,
  Slot,
  TrackerState,
  Weight
} from '@shared/legendary/tracker-types.ts'
import type { Notes, NoteKey } from '@shared/notes.ts'
import type { CraftingExportSection } from '@shared/crafting/export.ts'
import type { CalculatorState, CraftingResult } from '@shared/crafting/types.ts'
import type { ItemRef } from '@shared/characters.ts'
import type { UpdateState } from '@shared/updates.ts'
import type { WikiArticle, WikiBounds, WikiSearchResult, WikiState } from '@shared/wiki.ts'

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
  trackerSetSlots: 'tracker:setSlots',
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
  wikiArticle: 'wiki:article',
  wikiSearch: 'wiki:search',
  /** Main → renderer push of the panel's navigation state. */
  wikiState: 'wiki:state',
  inventoryIndex: 'inventory:index',
  inventoryCleanup: 'inventory:cleanup',
  walletOverview: 'wallet:overview',
  walletSessions: 'wallet:sessions',
  walletSessionStart: 'wallet:sessionStart',
  walletSessionPreview: 'wallet:sessionPreview',
  walletSessionStop: 'wallet:sessionStop',
  walletSessionDiscard: 'wallet:sessionDiscard',
  walletSessionRemove: 'wallet:sessionRemove',
  walletSessionsExport: 'wallet:sessionsExport',
  walletSessionsImport: 'wallet:sessionsImport',
  minisOverview: 'minis:overview',
  materialStorage: 'materials:storage',
  legendaryArmory: 'legendaryArmory:get',
  masteryPoints: 'masteryPoints:overview',
  bankContents: 'bank:contents',
  pricesItemValues: 'prices:itemValues',
  wizardsVaultOverview: 'wizardsVault:overview',
  fractalsDaily: 'fractals:daily',
  raidsWeekly: 'raids:weekly',
  eventLootDaily: 'eventLoot:daily',
  eventRemindersState: 'eventReminders:state',
  eventRemindersSetEnabled: 'eventReminders:setEnabled',
  eventRemindersSetLeadMinutes: 'eventReminders:setLeadMinutes',
  eventRemindersSetReminded: 'eventReminders:setReminded',
  /** Main → renderer push: a reminder notification was clicked. */
  eventRemindersOpened: 'eventReminders:opened',
  provisionerTokens: 'provisioner:tokens',
  killproofProfile: 'killproof:profile',
  dashboardPreferences: 'dashboard:preferences',
  dashboardSetWidgetVisible: 'dashboard:setWidgetVisible',
  dashboardChecklist: 'dashboard:checklist',
  dashboardSetChecklistItemDone: 'dashboard:setChecklistItemDone',
  achievementsCatalog: 'achievements:catalog',
  achievementsProgress: 'achievements:progress',
  achievementsObjectiveNames: 'achievements:objectiveNames',
  achievementsTracked: 'achievements:tracked',
  achievementsSetTracked: 'achievements:setTracked',
  notesGet: 'notes:get',
  notesSet: 'notes:set',
  craftingSearchItems: 'crafting:searchItems',
  craftingGetState: 'crafting:getState',
  craftingSetState: 'crafting:setState',
  craftingCalculate: 'crafting:calculate',
  craftingExportCsv: 'crafting:exportCsv',
  charactersOverview: 'characters:overview',
  charactersDetail: 'characters:detail',
  charactersStoryJournal: 'characters:storyJournal',
  charactersMapCompletion: 'characters:mapCompletion',
  charactersSetMapCompleted: 'characters:setMapCompleted',
  updatesState: 'updates:state',
  updatesCheck: 'updates:check',
  updatesDownload: 'updates:download',
  updatesInstall: 'updates:install',
  updatesSetIncludePrereleases: 'updates:setIncludePrereleases',
  /** Main → renderer push of the update state. */
  updatesChanged: 'updates:changed',
  arcdpsStatus: 'arcdps:status',
  arcdpsChooseFolder: 'arcdps:chooseFolder',
  arcdpsResetFolder: 'arcdps:resetFolder',
  arcdpsSetLogging: 'arcdps:setLogging',
  arcdpsSetBosses: 'arcdps:setBosses',
  combatLogsList: 'combatLogs:list',
  combatLogsUpload: 'combatLogs:upload',
  combatLogsReport: 'combatLogs:report',
  combatLogsSetSettings: 'combatLogs:setSettings',
  /** Main → renderer push (no payload): the log list or an upload status changed. */
  combatLogsChanged: 'combatLogs:changed'
} as const

/** Completed map IDs per character name. */
export type MapCompletionState = Record<string, number[]>

/** API exposed on `window.gwHelper` by the preload script. */
export interface GwHelperApi {
  /** Node's `process.platform`, used to name the OS keychain that protects API keys. */
  platform: string
  accounts: {
    list: () => Promise<IpcResult<AccountSummary[]>>
    add: (apiKey: string) => Promise<IpcResult<AccountSummary>>
    remove: (accountId: string) => Promise<IpcResult<null>>
    login: (accountId: string) => Promise<IpcResult<AccountSession>>
  }
  tracker: {
    getSnapshot: (input: AccountReadInput) => Promise<IpcResult<ProgressSnapshot>>
    getState: (accountId: string) => Promise<IpcResult<TrackerState>>
    setManual: (input: { accountId: string; stepId: string; isDone: boolean }) => Promise<IpcResult<TrackerState>>
    setWeight: (input: { accountId: string; setId: ArmorSetId; weight: Weight }) => Promise<IpcResult<TrackerState>>
    setSlots: (input: { accountId: string; setId: ArmorSetId; slots: readonly Slot[] }) => Promise<IpcResult<TrackerState>>
    setPriority: (input: { accountId: string; goalId: GoalId }) => Promise<IpcResult<TrackerState>>
    setEtaSettings: (input: { accountId: string; settings: EtaSettings }) => Promise<IpcResult<TrackerState>>
    getHistory: (accountId: string) => Promise<IpcResult<HistoryEntry[]>>
    /** Instant-buy Trading Post prices in copper, keyed by item ID. */
    getPrices: () => Promise<IpcResult<Record<string, number>>>
  }
  inventory: {
    /** Cached item index across characters, bank, shared slots and material storage; rebuilt when 15+ minutes old. */
    getIndex: (input: AccountReadInput) => Promise<IpcResult<InventoryIndex>>
    /** Sell, salvage and use-up suggestions built on the inventory index and current Trading Post prices. */
    getCleanupPlan: (input: AccountReadInput) => Promise<IpcResult<CleanupPlan>>
  }
  wallet: {
    /** All currencies with the account's balances; cached for 5 minutes unless `force`. */
    getOverview: (input: AccountReadInput) => Promise<IpcResult<WalletOverview>>
    /** The running play session (if any) and completed sessions, newest first; saved per account. */
    getSessions: (accountId: string) => Promise<IpcResult<WalletSessionState>>
    /** Snapshots the wallet and items as the session's starting point; a running session is kept as is. */
    startSession: (accountId: string) => Promise<IpcResult<WalletSessionState>>
    /** Wallet, item and Trading Post changes plus the snapshots since the running session started; cached unless `force`. */
    getSessionPreview: (input: AccountReadInput) => Promise<IpcResult<WalletSessionPreview>>
    /** Snapshots the wallet and items again and stores what changed as a completed session. */
    stopSession: (accountId: string) => Promise<IpcResult<WalletSessionState>>
    discardSession: (accountId: string) => Promise<IpcResult<WalletSessionState>>
    removeSession: (input: { accountId: string; sessionId: string }) => Promise<IpcResult<WalletSessionState>>
    /** Asks where to save, then writes every account's sessions as JSON (importable) or CSV (one row per session). */
    exportAllSessions: (input: SessionExportInput) => Promise<IpcResult<SessionExportResult>>
    /** Asks for an exported JSON file and merges its sessions into the matching accounts on this device. */
    importSessions: () => Promise<IpcResult<SessionImportResult>>
  }
  minis: {
    /** Every miniature with the account's unlock state; cached for 5 minutes unless `force`. */
    getOverview: (input: AccountReadInput) => Promise<IpcResult<MiniOverview>>
  }
  materials: {
    /** Current material storage grouped by category, including empty slots. */
    getStorage: (accountId: string) => Promise<IpcResult<MaterialStorage>>
  }
  legendaryArmory: {
    /** Every Legendary Armory item grouped by category, with the account's unlocked counts. */
    get: (accountId: string) => Promise<IpcResult<LegendaryArmory>>
  }
  masteryPoints: {
    /** Every mastery point by region with the account's unlock state; cached for 5 minutes unless `force`. */
    getOverview: (input: AccountReadInput) => Promise<IpcResult<MasteryPointsOverview>>
  }
  bank: {
    /** Current bank contents split into 30-slot tabs, including empty slots. */
    getContents: (accountId: string) => Promise<IpcResult<BankContents>>
  }
  prices: {
    /** Trading Post prices, vendor value and flags per item ID; prices are cached 15 minutes. */
    getItemValues: (itemIds: readonly number[]) => Promise<IpcResult<ItemValues>>
  }
  wizardsVault: {
    /** Daily, weekly and special objectives; cached for 5 minutes unless `force`. */
    getOverview: (input: AccountReadInput) => Promise<IpcResult<WizardsVaultOverview>>
  }
  fractals: {
    /** Today's daily fractals with completion; cached for 5 minutes (never past daily reset) unless `force`. */
    getDaily: (input: AccountReadInput) => Promise<IpcResult<DailyFractals>>
  }
  raids: {
    /** Every raid wing with this week's clears; cached for 5 minutes (never past weekly reset) unless `force`. */
    getWeekly: (input: AccountReadInput) => Promise<IpcResult<WeeklyRaids>>
  }
  eventLoot: {
    /** World bosses and meta chests looted today; cached for 5 minutes (never past daily reset) unless `force`. */
    getDaily: (input: AccountReadInput) => Promise<IpcResult<DailyLoot>>
  }
  /** Desktop reminders before chosen world bosses and metas (app-wide, not per account); fire while the app runs. */
  eventReminders: {
    getState: () => Promise<IpcResult<EventReminderState>>
    setEnabled: (isEnabled: boolean) => Promise<IpcResult<EventReminderState>>
    setLeadMinutes: (leadMinutes: number) => Promise<IpcResult<EventReminderState>>
    setReminded: (input: { key: string; isReminded: boolean }) => Promise<IpcResult<EventReminderState>>
    /** Returns an unsubscribe function. */
    onOpened: (listener: (opened: EventReminderOpened) => void) => () => void
  }
  provisioner: {
    /** Each weekly Faction Provisioner tab's cheapest token by instant-buy price; cached for 15 minutes unless `force`. */
    getTokens: (input: { force: boolean }) => Promise<IpcResult<ProvisionerTokens>>
  }
  /** Third-party: the account's public killproof.me profile, looked up by account name. */
  killproof: {
    /** Kill proofs, tokens, coffers and titles; cached for 10 minutes unless `force`. */
    getProfile: (input: AccountReadInput) => Promise<IpcResult<KillproofProfile>>
  }
  /** Which home dashboard widgets are shown, saved per account. */
  dashboard: {
    getPreferences: (accountId: string) => Promise<IpcResult<DashboardPreferences>>
    setWidgetVisible: (input: {
      accountId: string
      widgetId: DashboardWidgetId
      isVisible: boolean
    }) => Promise<IpcResult<DashboardPreferences>>
    /** Hand-ticked widget items, saved per account; cleared when the checklist's purchase limit resets. */
    getChecklist: (input: { accountId: string; checklistId: ChecklistId }) => Promise<IpcResult<ChecklistProgress>>
    setChecklistItemDone: (input: {
      accountId: string
      checklistId: ChecklistId
      item: string
      isDone: boolean
    }) => Promise<IpcResult<ChecklistProgress>>
  }
  achievements: {
    /** Every group, category and definition; cached on disk for 24h unless `force`. */
    getCatalog: (input: { force: boolean }) => Promise<IpcResult<AchievementCatalogResponse>>
    /** The account's progress and daily/monthly AP; cached for 5 minutes unless `force`. */
    getProgress: (input: AccountReadInput) => Promise<IpcResult<AchievementProgress>>
    /** Item, skin and mini names for an achievement's objectives, keyed by bit index. */
    getObjectiveNames: (achievementId: number) => Promise<IpcResult<ObjectiveNames>>
    /** Achievements the account tracks on the dashboard and in the sidebar, in tracking order. */
    getTracked: (accountId: string) => Promise<IpcResult<TrackedAchievements>>
    setTracked: (input: {
      accountId: string
      achievementId: number
      isTracked: boolean
    }) => Promise<IpcResult<TrackedAchievements>>
  }
  characters: {
    /** Every character with overview statistics; cached for 5 minutes unless `force`. */
    getOverview: (input: AccountReadInput) => Promise<IpcResult<CharacterOverview>>
    getDetail: (input: {
      accountId: string
      characterName: string
      force: boolean
    }) => Promise<IpcResult<CharacterDetail>>
    getStoryJournal: (input: {
      accountId: string
      characterName: string
      force: boolean
    }) => Promise<IpcResult<StoryJournal>>
    /** Hand-ticked map completion, saved per account; the API has no completion data. */
    getMapCompletion: (accountId: string) => Promise<IpcResult<MapCompletionState>>
    setMapCompleted: (input: {
      accountId: string
      characterName: string
      mapId: number
      isCompleted: boolean
    }) => Promise<IpcResult<MapCompletionState>>
  }
  /** Free-text notes per step, collection item and achievement, saved per account. */
  notes: {
    get: (accountId: string) => Promise<IpcResult<Notes>>
    /** Blank text removes the note. */
    set: (input: { accountId: string; key: NoteKey; text: string }) => Promise<IpcResult<Notes>>
  }
  /** Crafting calculator: recipe trees, costs and shopping lists for chosen items, with the page state saved per account. */
  crafting: {
    /** Items some recipe makes; the first search builds the recipe index (official + Mystic Forge + merchant). */
    searchItems: (query: string) => Promise<IpcResult<ItemRef[]>>
    getState: (accountId: string) => Promise<IpcResult<CalculatorState>>
    setState: (input: { accountId: string; state: CalculatorState }) => Promise<IpcResult<CalculatorState>>
    /** Calculates the saved state; `force` refetches owned items. */
    calculate: (input: { accountId: string; force: boolean }) => Promise<IpcResult<CraftingResult>>
    /** Asks where to save, then writes the section as CSV; null when the dialog was cancelled. */
    exportCsv: (input: { accountId: string; section: CraftingExportSection }) => Promise<IpcResult<string | null>>
  }
  /** In-app wiki panel; only wiki.guildwars2.com URLs are accepted. */
  wiki: {
    open: (url: string) => Promise<IpcResult<null>>
    close: () => Promise<IpcResult<null>>
    setBounds: (bounds: WikiBounds) => Promise<IpcResult<null>>
    back: () => Promise<IpcResult<null>>
    forward: () => Promise<IpcResult<null>>
    openInBrowser: () => Promise<IpcResult<null>>
    /** A page's parser output (untrusted HTML), fetched by the main process and cached for an hour. */
    getArticle: (wikiPath: string) => Promise<IpcResult<WikiArticle>>
    /** Page titles and full-text matches for free text, fetched by the main process and cached for ten minutes. */
    search: (query: string) => Promise<IpcResult<WikiSearchResult[]>>
    /** Returns an unsubscribe function. */
    onState: (listener: (state: WikiState) => void) => () => void
  }
  /** App updates from the GitHub releases: installed in the app on Windows, opened in the browser on macOS. */
  updates: {
    getState: () => Promise<IpcResult<UpdateState>>
    check: () => Promise<IpcResult<UpdateState>>
    /** Opens the installer in the browser where the app cannot install it itself. */
    download: () => Promise<IpcResult<UpdateState>>
    /** Quits and installs a downloaded update. */
    install: () => Promise<IpcResult<null>>
    setIncludePrereleases: (includePrereleases: boolean) => Promise<IpcResult<UpdateState>>
    /** Returns an unsubscribe function. */
    onState: (listener: (state: UpdateState) => void) => () => void
  }
  /** The local Guild Wars 2 install and arcdps's logging settings (app-wide, not per account). */
  arcdps: {
    getStatus: () => Promise<IpcResult<ArcdpsStatus>>
    /** Opens a folder picker; a cancelled picker returns the unchanged status. */
    chooseFolder: (kind: FolderKind) => Promise<IpcResult<ArcdpsStatus>>
    /** Back to auto-detection (gw2) or the folder arcdps.ini names (logs). */
    resetFolder: (kind: FolderKind) => Promise<IpcResult<ArcdpsStatus>>
    /** Writes arcdps.ini (after a .bak copy); refused while the game runs. */
    setLogging: (isEnabled: boolean) => Promise<IpcResult<ArcdpsStatus>>
    setBosses: (input: CapturedBossLists) => Promise<IpcResult<ArcdpsStatus>>
  }
  /** arcdps combat logs on disk and their dps.report uploads. */
  combatLogs: {
    list: () => Promise<IpcResult<CombatLogList>>
    /** Queues uploads and returns at once; `onChanged` fires as they progress. */
    upload: (paths: readonly string[]) => Promise<IpcResult<CombatLogList>>
    /** Trimmed Elite Insights report for an upload; cached after the first fetch. */
    getReport: (uploadId: string) => Promise<IpcResult<EncounterSummary>>
    setSettings: (patch: Partial<CombatLogSettings>) => Promise<IpcResult<CombatLogList>>
    /** Returns an unsubscribe function. */
    onChanged: (listener: () => void) => () => void
  }
}
