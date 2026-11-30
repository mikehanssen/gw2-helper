import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'
import { createFileAccountRepository } from '@main/accounts/account-repository.ts'
import { createAccountService } from '@main/accounts/account-service.ts'
import { createSafeStorageCipher } from '@main/accounts/secret-cipher.ts'
import { createGw2Client } from '@main/gw2/gw2-client.ts'
import { registerAccountHandlers } from '@main/ipc/register-account-handlers.ts'
import { createSenderValidator } from '@main/ipc/trusted-sender.ts'
import { logger } from '@main/logger.ts'

const ACCOUNTS_FILE_NAME = 'accounts.json'
const WINDOW_SIZE = { width: 1100, height: 720, minWidth: 820, minHeight: 560 }
/** Only these origins may be opened in the user's browser from links inside the app. */
const EXTERNAL_LINK_ALLOWLIST = ['https://account.arena.net', 'https://wiki.guildwars2.com']

const RENDERER_INDEX_PATH = join(__dirname, '../renderer/index.html')
/** electron-vite sets this in dev; it is ignored in packaged builds. */
const DEV_SERVER_URL = !app.isPackaged ? (process.env['ELECTRON_RENDERER_URL'] ?? null) : null

function isAllowedExternalUrl(url: string): boolean {
  return EXTERNAL_LINK_ALLOWLIST.some((origin) => url === origin || url.startsWith(`${origin}/`))
}

function createMainWindow(): void {
  const window = new BrowserWindow({
    ...WINDOW_SIZE,
    show: false,
    title: 'GW Helper',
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

  if (DEV_SERVER_URL) {
    void window.loadURL(DEV_SERVER_URL)
  } else {
    void window.loadFile(RENDERER_INDEX_PATH)
  }
}

app.whenReady().then(() => {
  const accountService = createAccountService({
    repository: createFileAccountRepository(join(app.getPath('userData'), ACCOUNTS_FILE_NAME)),
    gw2Client: createGw2Client(),
    cipher: createSafeStorageCipher()
  })
  registerAccountHandlers(accountService, createSenderValidator(RENDERER_INDEX_PATH, DEV_SERVER_URL))
  createMainWindow()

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
