import { readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { DPS_REPORT_ORIGIN } from '@shared/combat-logs.ts'
import { KILLPROOF_ORIGIN } from '@shared/killproof.ts'
import { RELEASES_URL_PREFIX } from '@shared/updates.ts'
import { usefulLinkOrigins } from '@shared/useful-links.ts'
import { EVENT_METAS } from '@shared/event-timers/event-metas.ts'
import type { EventReminderOpened } from '@shared/event-timers/event-reminders.ts'
import type { EventOccurrence } from '@shared/event-timers/event-schedule.ts'
import type { SessionExportFormat } from '@shared/session-transfer.ts'
import { app, BrowserWindow, clipboard, dialog, Notification, shell } from 'electron'
import { createArcdpsService } from '@main/arcdps/arcdps-service.ts'
import { createFileArcdpsSettingsRepository } from '@main/arcdps/arcdps-settings-repository.ts'
import { createGameProcessProbe } from '@main/arcdps/game-process.ts'
import { locateGw2Dir } from '@main/arcdps/gw2-locator.ts'
import { createFileCombatLogRepository } from '@main/combat-logs/combat-log-repository.ts'
import { createCombatLogService } from '@main/combat-logs/combat-log-service.ts'
import { createDpsReportClient } from '@main/combat-logs/dps-report-client.ts'
import { createLogWatcher } from '@main/combat-logs/log-watcher.ts'
import { createFileAccountRepository } from '@main/accounts/account-repository.ts'
import { createAccountService, ACCOUNT_NOT_FOUND_MESSAGE } from '@main/accounts/account-service.ts'
import { createSafeStorageCipher } from '@main/accounts/secret-cipher.ts'
import { createFileAchievementCatalogRepository } from '@main/achievements/achievement-catalog-repository.ts'
import { createAchievementService } from '@main/achievements/achievement-service.ts'
import { createFileTrackedAchievementsRepository } from '@main/achievements/tracked-achievements-repository.ts'
import { createFileChecklistRepository } from '@main/dashboard/checklist-repository.ts'
import { createFileDashboardPreferencesRepository } from '@main/dashboard/dashboard-preferences-repository.ts'
import { createFileEventReminderRepository } from '@main/event-reminders/event-reminder-repository.ts'
import { createEventReminderService } from '@main/event-reminders/event-reminder-service.ts'
import { createDailyFractalsService } from '@main/fractals/daily-fractals-service.ts'
import { withAccountResponseCache } from '@main/gw2/account-response-cache.ts'
import { createGw2Client } from '@main/gw2/gw2-client.ts'
import { createFileInventoryCacheRepository } from '@main/inventory/inventory-cache-repository.ts'
import { createInventoryCleanupService } from '@main/inventory/inventory-cleanup-service.ts'
import { createInventoryService } from '@main/inventory/inventory-service.ts'
import { createFileItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import { registerAccountHandlers } from '@main/ipc/register-account-handlers.ts'
import { registerAchievementHandlers } from '@main/ipc/register-achievement-handlers.ts'
import { registerArcdpsHandlers } from '@main/ipc/register-arcdps-handlers.ts'
import { registerDashboardHandlers } from '@main/ipc/register-dashboard-handlers.ts'
import { registerFractalsHandlers } from '@main/ipc/register-fractals-handlers.ts'
import { registerChecklistHandlers } from '@main/ipc/register-checklist-handlers.ts'
import { registerProvisionerHandlers } from '@main/ipc/register-provisioner-handlers.ts'
import { registerRaidsHandlers } from '@main/ipc/register-raids-handlers.ts'
import { registerEventLootHandlers } from '@main/ipc/register-event-loot-handlers.ts'
import { registerKillproofHandlers } from '@main/ipc/register-killproof-handlers.ts'
import { registerNotesHandlers } from '@main/ipc/register-notes-handlers.ts'
import { registerCharacterHandlers } from '@main/ipc/register-character-handlers.ts'
import { registerInventoryHandlers } from '@main/ipc/register-inventory-handlers.ts'
import { registerWalletHandlers } from '@main/ipc/register-wallet-handlers.ts'
import { registerMinisHandlers } from '@main/ipc/register-minis-handlers.ts'
import { registerMaterialsHandlers } from '@main/ipc/register-materials-handlers.ts'
import { registerLegendaryArmoryHandlers } from '@main/ipc/register-legendary-armory-handlers.ts'
import { registerMasteryPointsHandlers } from '@main/ipc/register-mastery-points-handlers.ts'
import { registerBankHandlers } from '@main/ipc/register-bank-handlers.ts'
import { registerPriceHandlers } from '@main/ipc/register-price-handlers.ts'
import { registerTrackerHandlers } from '@main/ipc/register-tracker-handlers.ts'
import { registerWikiHandlers } from '@main/ipc/register-wiki-handlers.ts'
import { registerWizardsVaultHandlers } from '@main/ipc/register-wizards-vault-handlers.ts'
import { createSenderValidator } from '@main/ipc/trusted-sender.ts'
import { createLegendaryArmoryService } from '@main/legendary-armory/legendary-armory-service.ts'
import { createMasteryPointsService } from '@main/mastery-points/mastery-points-service.ts'
import { createPriceService } from '@main/legendary/price-service.ts'
import { createFileProgressHistoryRepository } from '@main/legendary/progress-history-repository.ts'
import { createProgressService } from '@main/legendary/progress-service.ts'
import { createFileTrackerStateRepository } from '@main/legendary/tracker-state-repository.ts'
import { logger } from '@main/logger.ts'
import { createItemPriceService } from '@main/prices/item-price-service.ts'
import { createItemValueLoader } from '@main/prices/item-value-loader.ts'
import { createWalletService } from '@main/wallet/wallet-service.ts'
import { createFileWalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'
import { createSessionCheckpointScheduler } from '@main/wallet/session-checkpoint-scheduler.ts'
import { createSessionTransferService } from '@main/wallet/session-transfer-service.ts'
import type { OpenTextFile, SaveTextFile } from '@main/wallet/session-transfer-service.ts'
import { createWalletSessionService } from '@main/wallet/wallet-session-service.ts'
import { createTradingPostService } from '@main/trading-post/trading-post-service.ts'
import { createCraftDetector } from '@main/recipes/craft-detector.ts'
import { createMinisService } from '@main/minis/minis-service.ts'
import { fetchGemStoreMiniItemIds } from '@main/minis/gem-store-minis.ts'
import { fetchMiniAcquisitionData } from '@main/minis/mini-acquisitions.ts'
import { createFileNotesRepository } from '@main/notes/notes-repository.ts'
import { createCharactersService } from '@main/characters/characters-service.ts'
import { createCharacterGameData } from '@main/characters/game-data.ts'
import { createFileMapCompletionRepository } from '@main/characters/map-completion-repository.ts'
import { createProvisionerTokensService } from '@main/provisioner/provisioner-tokens-service.ts'
import { createWeeklyRaidsService } from '@main/raids/weekly-raids-service.ts'
import { createDailyLootService } from '@main/event-loot/daily-loot-service.ts'
import { createKillproofService } from '@main/killproof/killproof-service.ts'
import { createMaterialStorageService } from '@main/materials/material-storage-service.ts'
import { createBankService } from '@main/bank/bank-service.ts'
import { createWikiContentService } from '@main/wiki/wiki-content-service.ts'
import { createWikiPanel } from '@main/wiki/wiki-panel.ts'
import { createWizardsVaultService } from '@main/wizards-vault/wizards-vault-service.ts'
import type { WikiPanel } from '@main/wiki/wiki-panel.ts'
import { registerUpdateHandlers } from '@main/ipc/register-update-handlers.ts'
import { registerEventReminderHandlers } from '@main/ipc/register-event-reminder-handlers.ts'
import { createFileAppSettingsRepository } from '@main/updates/app-settings-repository.ts'
import { loadOnce } from '@main/cache/load-once.ts'
import { createFileCalculatorStateRepository } from '@main/crafting/calculator-state-repository.ts'
import { createCraftableItemSearch } from '@main/crafting/craftable-item-search.ts'
import { createCraftingService } from '@main/crafting/crafting-service.ts'
import { loadCustomRecipes } from '@main/crafting/custom-recipes-data.ts'
import { createFileRecipeCatalogStore, createRecipeCatalog } from '@main/crafting/recipe-catalog.ts'
import { registerCraftingHandlers } from '@main/ipc/register-crafting-handlers.ts'
import { selectStrategyFactory } from '@main/updates/platform-strategy.ts'
import { createUpdateService } from '@main/updates/update-service.ts'

const ACCOUNTS_FILE_NAME = 'accounts.json'
const TRACKER_FILE_NAME = 'legendary-tracker.json'
const HISTORY_FILE_NAME = 'progress-history.json'
const INVENTORY_CACHE_FILE_NAME = 'inventory-cache.json'
const ITEM_DETAILS_FILE_NAME = 'item-details-cache.json'
const DASHBOARD_FILE_NAME = 'dashboard-preferences.json'
const ACHIEVEMENT_CATALOG_FILE_NAME = 'achievement-catalog.json'
const TRACKED_ACHIEVEMENTS_FILE_NAME = 'tracked-achievements.json'
const NOTES_FILE_NAME = 'notes.json'
const MAP_COMPLETION_FILE_NAME = 'map-completion.json'
const CHECKLISTS_FILE_NAME = 'dashboard-checklists.json'
const APP_SETTINGS_FILE_NAME = 'app-settings.json'
const WALLET_SESSIONS_FILE_NAME = 'wallet-sessions.json'
const ARCDPS_SETTINGS_FILE_NAME = 'arcdps-settings.json'
const COMBAT_LOGS_FILE_NAME = 'combat-logs.json'
const EVENT_REMINDERS_FILE_NAME = 'event-reminders.json'
const CRAFTING_CALCULATOR_FILE_NAME = 'crafting-calculator.json'
const RECIPE_CATALOG_FILE_NAME = 'recipe-catalog.json'
/** Matches `appId` in electron-builder.yml; Windows only shows notifications for an app with this ID. */
const APP_USER_MODEL_ID = 'com.gwhelper.app'
const WINDOW_SIZE = { width: 1100, height: 720, minWidth: 820, minHeight: 560 }
/**
 * Only these origins (or the release pages, for update notes) may be opened in the user's browser from the app.
 * The Useful links page adds its sites' origins.
 */
const EXTERNAL_LINK_ALLOWLIST = [
  'https://account.arena.net',
  'https://wiki.guildwars2.com',
  KILLPROOF_ORIGIN,
  DPS_REPORT_ORIGIN,
  RELEASES_URL_PREFIX.replace(/\/$/, ''),
  ...usefulLinkOrigins()
]

/** Wiki handlers are registered once; each window (macOS can recreate it) gets its own panel. */
let wikiPanel: WikiPanel | null = null

const RENDERER_INDEX_PATH = join(__dirname, '../renderer/index.html')
/** electron-vite sets this in dev; it is ignored in packaged builds. */
const DEV_SERVER_URL = !app.isPackaged ? (process.env['ELECTRON_RENDERER_URL'] ?? null) : null
/** Packaged builds get their icon from electron-builder (build/); in dev, Electron would show its own. */
const DEV_ICON_PATH = !app.isPackaged ? join(__dirname, '../../build/icon.png') : undefined

function isAllowedExternalUrl(url: string): boolean {
  return EXTERNAL_LINK_ALLOWLIST.some((origin) => url === origin || url.startsWith(`${origin}/`))
}

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    ...WINDOW_SIZE,
    show: false,
    title: 'GW Helper',
    icon: DEV_ICON_PATH,
    backgroundColor: '#14161a',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  window.once('ready-to-show', () => window.show())

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event) => event.preventDefault())

  const panel = createWikiPanel(window, (state) => {
    if (!window.isDestroyed()) window.webContents.send(IPC_CHANNELS.wikiState, state)
  })
  wikiPanel = panel
  // A renderer reload (dev) forgets the panel chrome, so drop the native view too.
  window.webContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) panel.close()
  })
  window.on('closed', () => {
    panel.dispose()
    if (wikiPanel === panel) wikiPanel = null
  })

  if (DEV_SERVER_URL) {
    void window.loadURL(DEV_SERVER_URL)
  } else {
    void window.loadFile(RENDERER_INDEX_PATH)
  }
  return window
}

function broadcast(channel: string, payload?: unknown): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send(channel, payload)
  }
}

const EXPORT_FILTERS: Readonly<Record<SessionExportFormat, Electron.FileFilter>> = {
  json: { name: 'JSON', extensions: ['json'] },
  csv: { name: 'CSV', extensions: ['csv'] }
}

/** Exports go wherever the user picks; the file is theirs, so it gets normal permissions rather than `0600`. */
const saveTextFile: SaveTextFile = async ({ defaultFileName, format, content }) => {
  const parent = BrowserWindow.getFocusedWindow()
  const options: Electron.SaveDialogOptions = {
    defaultPath: join(app.getPath('downloads'), defaultFileName),
    filters: [EXPORT_FILTERS[format]]
  }
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return null
  await writeFile(result.filePath, content, 'utf8')
  return result.filePath
}

/** Checks the size before reading, so a huge file is refused without loading it. */
const openTextFile: OpenTextFile = async (maxBytes) => {
  const parent = BrowserWindow.getFocusedWindow()
  const options: Electron.OpenDialogOptions = { properties: ['openFile'], filters: [EXPORT_FILTERS.json] }
  const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  const filePath = result.canceled ? undefined : result.filePaths[0]
  if (!filePath) return null
  if ((await stat(filePath)).size > maxBytes) return { filePath, content: null }
  return { filePath, content: await readFile(filePath, 'utf8') }
}

async function chooseDirectory(title: string): Promise<string | null> {
  const parent = BrowserWindow.getFocusedWindow()
  const options: Electron.OpenDialogOptions = { title, properties: ['openDirectory'] }
  const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  return result.canceled ? null : (result.filePaths[0] ?? null)
}

interface ArcdpsWiring {
  userDataPath: string
  userAgent: string
  isTrustedSender: ReturnType<typeof createSenderValidator>
}

/** arcdps settings, the combat log folder watcher and dps.report uploads (app-wide, not per account). */
function registerArcdps({ userDataPath, userAgent, isTrustedSender }: Readonly<ArcdpsWiring>) {
  const settings = createFileArcdpsSettingsRepository(join(userDataPath, ARCDPS_SETTINGS_FILE_NAME))
  const arcdpsService = createArcdpsService({
    settings,
    locateGw2Dir: () =>
      locateGw2Dir({ platform: process.platform, homeDir: app.getPath('home'), env: process.env }),
    isGameRunning: createGameProcessProbe(process.platform),
    documentsDir: app.getPath('documents')
  })
  const notifyChanged = () => broadcast(IPC_CHANNELS.combatLogsChanged)
  const logWatcher = createLogWatcher({
    onLogReady: (path) => void combatLogService.handleLogReady(path),
    onChange: () => {
      combatLogService.invalidate()
      notifyChanged()
    }
  })
  const combatLogService = createCombatLogService({
    getLogDir: arcdpsService.getLogDir,
    settings,
    repository: createFileCombatLogRepository(join(userDataPath, COMBAT_LOGS_FILE_NAME)),
    client: createDpsReportClient({ userAgent }),
    cipher: createSafeStorageCipher(),
    onChanged: notifyChanged,
    onLogDir: logWatcher.setDir
  })
  registerArcdpsHandlers(
    {
      arcdpsService,
      combatLogService,
      chooseDirectory,
      onFoldersChanged: () => {
        combatLogService.invalidate()
        notifyChanged()
      }
    },
    isTrustedSender
  )
  // Watch from launch so auto-upload works without opening the page first.
  void arcdpsService.getLogDir().then(logWatcher.setDir).catch((error: unknown) => {
    logger.warn('Could not resolve the combat log folder', error)
  })
  return { logWatcher }
}

interface EventReminderWiring {
  userDataPath: string
  isTrustedSender: ReturnType<typeof createSenderValidator>
  getLootedIds: () => Promise<ReadonlySet<string>>
}

/** Brings the app forward (re-creating the window on macOS) and tells the renderer which reminder was opened. */
function openReminder(occurrence: EventOccurrence): void {
  const window = BrowserWindow.getAllWindows()[0] ?? createMainWindow()
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
  const { chatLink } = occurrence.segment
  if (chatLink) clipboard.writeText(chatLink)
  const opened: EventReminderOpened = { eventName: occurrence.segment.name, isWaypointCopied: chatLink !== undefined }
  const announce = () => broadcast(IPC_CHANNELS.eventRemindersOpened, opened)
  // A re-created window only listens once its page has loaded.
  if (window.webContents.isLoading()) window.webContents.once('did-finish-load', announce)
  else announce()
}

function showReminder(occurrence: EventOccurrence): void {
  if (!Notification.isSupported()) return
  const { meta, segment, start } = occurrence
  const time = start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  // World boss metas group many bosses, so their own name ("World bosses") is not a map.
  const where = meta.isWorldBoss ? '' : `${meta.name} · `
  const notification = new Notification({
    title: `${segment.name} starts at ${time}`,
    body: `${where}Click to open the timer${segment.chatLink ? ' and copy the waypoint' : ''}.`
  })
  notification.on('click', () => openReminder(occurrence))
  notification.show()
}

/** Reminders run in main so they fire while the window is minimised or in the background. */
function registerEventReminders({ userDataPath, isTrustedSender, getLootedIds }: Readonly<EventReminderWiring>) {
  const service = createEventReminderService({
    repository: createFileEventReminderRepository(join(userDataPath, EVENT_REMINDERS_FILE_NAME)),
    metas: EVENT_METAS,
    notify: showReminder,
    getLootedIds
  })
  registerEventReminderHandlers(service, isTrustedSender)
  service.start()
  return service
}

app.whenReady().then(() => {
  if (DEV_ICON_PATH) app.dock?.setIcon(DEV_ICON_PATH)
  const userDataPath = app.getPath('userData')
  if (process.platform === 'win32') app.setAppUserModelId(APP_USER_MODEL_ID)
  const gw2Client = withAccountResponseCache(createGw2Client())
  const trackerStateRepository = createFileTrackerStateRepository(join(userDataPath, TRACKER_FILE_NAME))
  const historyRepository = createFileProgressHistoryRepository(join(userDataPath, HISTORY_FILE_NAME))
  const inventoryCache = createFileInventoryCacheRepository(join(userDataPath, INVENTORY_CACHE_FILE_NAME))
  const dashboardPreferences = createFileDashboardPreferencesRepository(join(userDataPath, DASHBOARD_FILE_NAME))
  const trackedAchievements = createFileTrackedAchievementsRepository(join(userDataPath, TRACKED_ACHIEVEMENTS_FILE_NAME))
  const notesRepository = createFileNotesRepository(join(userDataPath, NOTES_FILE_NAME))
  const craftingStateRepository = createFileCalculatorStateRepository(join(userDataPath, CRAFTING_CALCULATOR_FILE_NAME))
  const mapCompletionRepository = createFileMapCompletionRepository(join(userDataPath, MAP_COMPLETION_FILE_NAME))
  const checklistRepository = createFileChecklistRepository(join(userDataPath, CHECKLISTS_FILE_NAME))
  const walletSessionRepository = createFileWalletSessionRepository(join(userDataPath, WALLET_SESSIONS_FILE_NAME))
  const accountService = createAccountService({
    repository: createFileAccountRepository(join(userDataPath, ACCOUNTS_FILE_NAME)),
    gw2Client,
    cipher: createSafeStorageCipher(),
    onRemoved: async (accountId) => {
      const caches = [
        progressService,
        walletService,
        minisService,
        wizardsVaultService,
        dailyFractalsService,
        weeklyRaidsService,
        dailyLootService,
        killproofService,
        achievementService,
        masteryPointsService,
        charactersService
      ]
      for (const cache of caches) cache.clear(accountId)
      const stores = [
        trackerStateRepository,
        historyRepository,
        inventoryCache,
        dashboardPreferences,
        trackedAchievements,
        notesRepository,
        mapCompletionRepository,
        checklistRepository,
        walletSessionRepository,
        craftingStateRepository
      ]
      for (const store of stores) await store.delete(accountId)
    }
  })
  const progressService = createProgressService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    onSnapshot: historyRepository.record
  })
  const priceService = createPriceService({ gw2Client })
  const walletService = createWalletService({ gw2Client, getApiKey: accountService.getApiKey })
  const minisService = createMinisService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    getGemStoreItemIds: () => fetchGemStoreMiniItemIds(),
    getAcquisitionData: () => fetchMiniAcquisitionData()
  })
  const wizardsVaultService = createWizardsVaultService({ gw2Client, getApiKey: accountService.getApiKey })
  const dailyFractalsService = createDailyFractalsService({ gw2Client, getApiKey: accountService.getApiKey })
  const weeklyRaidsService = createWeeklyRaidsService({ gw2Client, getApiKey: accountService.getApiKey })
  const dailyLootService = createDailyLootService({ gw2Client, getApiKey: accountService.getApiKey })
  const provisionerTokensService = createProvisionerTokensService({ gw2Client })
  const itemDetails = createFileItemDetailsRepository(join(userDataPath, ITEM_DETAILS_FILE_NAME))
  const inventoryService = createInventoryService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    cache: inventoryCache,
    itemDetails
  })
  const resolveItemDetails = createItemDetailsResolver(gw2Client, itemDetails)
  // One price cache for every feature that prices arbitrary items.
  const itemPriceService = createItemPriceService({ gw2Client })
  const loadItemValues = createItemValueLoader({ resolveItemDetails, priceService: itemPriceService })
  const recipeCatalog = createRecipeCatalog({
    gw2Client,
    store: createFileRecipeCatalogStore(join(userDataPath, RECIPE_CATALOG_FILE_NAME)),
    customRecipes: loadCustomRecipes()
  })
  const craftingService = createCraftingService({
    catalog: recipeCatalog,
    stateRepository: craftingStateRepository,
    gw2Client,
    getApiKey: accountService.getApiKey,
    getInventoryIndex: inventoryService.getIndex,
    getCurrencies: loadOnce(() => gw2Client.getCurrencies()),
    priceService: itemPriceService,
    resolveItemDetails
  })
  const walletSessionService = createWalletSessionService({
    walletService,
    inventoryService,
    tradingPostService: createTradingPostService({ gw2Client, getApiKey: accountService.getApiKey }),
    resolveItemDetails,
    repository: walletSessionRepository,
    loadItemValues,
    detectCrafts: createCraftDetector({ gw2Client })
  })
  const sessionCheckpoints = createSessionCheckpointScheduler({
    listAccountIds: async () => (await accountService.list()).map((account) => account.id),
    walletSessionService
  })
  const inventoryCleanupService = createInventoryCleanupService({
    inventoryService,
    resolveItemDetails,
    priceService: itemPriceService
  })
  const materialStorageService = createMaterialStorageService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    itemDetails
  })
  const legendaryArmoryService = createLegendaryArmoryService({ gw2Client, getApiKey: accountService.getApiKey })
  const bankService = createBankService({ gw2Client, getApiKey: accountService.getApiKey, itemDetails })
  const achievementService = createAchievementService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    catalogRepository: createFileAchievementCatalogRepository(join(userDataPath, ACHIEVEMENT_CATALOG_FILE_NAME)),
    itemDetails
  })
  const masteryPointsService = createMasteryPointsService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    achievementService
  })

  const charactersService = createCharactersService({
    gw2Client,
    getApiKey: accountService.getApiKey,
    gameData: createCharacterGameData({ gw2Client }),
    itemDetails
  })

  const isTrustedSender = createSenderValidator(RENDERER_INDEX_PATH, DEV_SERVER_URL)
  registerAccountHandlers(accountService, isTrustedSender)
  const userAgent = `GW-Helper/${app.getVersion()} (Guild Wars 2 desktop companion app)`
  const killproofService = createKillproofService({
    userAgent,
    getAccountName: async (accountId) => {
      const account = (await accountService.list()).find((summary) => summary.id === accountId)
      if (!account) throw new Error(ACCOUNT_NOT_FOUND_MESSAGE)
      return account.name
    }
  })
  const wikiContentService = createWikiContentService({ userAgent })
  registerWikiHandlers(() => wikiPanel, wikiContentService, isTrustedSender)
  registerInventoryHandlers({ inventoryService, inventoryCleanupService }, isTrustedSender)
  const sessionTransferService = createSessionTransferService({
    accountService,
    repository: walletSessionRepository,
    saveTextFile,
    openTextFile
  })
  registerWalletHandlers({ accountService, walletService, walletSessionService, sessionTransferService }, isTrustedSender)
  sessionCheckpoints.start()
  registerMinisHandlers(minisService, isTrustedSender)
  registerMaterialsHandlers(materialStorageService, isTrustedSender)
  registerLegendaryArmoryHandlers(legendaryArmoryService, isTrustedSender)
  registerMasteryPointsHandlers(masteryPointsService, isTrustedSender)
  registerBankHandlers(bankService, isTrustedSender)
  registerPriceHandlers(loadItemValues, isTrustedSender)
  registerWizardsVaultHandlers(wizardsVaultService, isTrustedSender)
  registerFractalsHandlers(dailyFractalsService, isTrustedSender)
  registerRaidsHandlers(weeklyRaidsService, isTrustedSender)
  registerEventLootHandlers(dailyLootService, isTrustedSender)
  registerProvisionerHandlers(provisionerTokensService, isTrustedSender)
  registerChecklistHandlers({ accountService, checklistRepository }, isTrustedSender)
  registerKillproofHandlers(killproofService, isTrustedSender)
  registerDashboardHandlers({ accountService, preferencesRepository: dashboardPreferences }, isTrustedSender)
  registerNotesHandlers({ accountService, notesRepository }, isTrustedSender)
  registerCraftingHandlers(
    {
      accountService,
      stateRepository: craftingStateRepository,
      craftingService,
      searchItems: createCraftableItemSearch({ catalog: recipeCatalog, resolveItemDetails }),
      saveTextFile
    },
    isTrustedSender
  )
  registerCharacterHandlers({ accountService, charactersService, mapCompletionRepository }, isTrustedSender)
  registerAchievementHandlers(
    { accountService, achievementService, trackedRepository: trackedAchievements },
    isTrustedSender
  )
  registerTrackerHandlers(
    { accountService, progressService, trackerStateRepository, historyRepository, priceService },
    isTrustedSender
  )
  const updateService = createUpdateService({
    createStrategy: selectStrategyFactory({
      isPackaged: app.isPackaged,
      platform: process.platform,
      arch: process.arch,
      currentVersion: app.getVersion(),
      userAgent,
      openExternal: (url) => shell.openExternal(url)
    }),
    settingsRepository: createFileAppSettingsRepository(join(userDataPath, APP_SETTINGS_FILE_NAME)),
    currentVersion: app.getVersion(),
    onState: (state) => broadcast(IPC_CHANNELS.updatesChanged, state)
  })
  registerUpdateHandlers(updateService, isTrustedSender)
  const { logWatcher } = registerArcdps({ userDataPath, userAgent, isTrustedSender })
  const eventReminderService = registerEventReminders({
    userDataPath,
    isTrustedSender,
    getLootedIds: async () => {
      const accountId = accountService.getLastLoggedInAccountId()
      return accountId ? dailyLootService.getLootedIdsOrEmpty(accountId) : new Set()
    }
  })
  app.on('before-quit', () => {
    updateService.stop()
    logWatcher.stop()
    eventReminderService.stop()
    sessionCheckpoints.stop()
  })
  createMainWindow()
  void updateService.start()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
}).catch((error: unknown) => {
  logger.error('Failed to start application', error)
  app.quit()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
