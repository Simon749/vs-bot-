import { app, BrowserWindow, session, shell } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import { JsonStore } from './services/store'
import { StateService, defaultState, type AppState } from './services/state'
import { Logger } from './logging/logger'
import { FileLogSink } from './logging/file-sink'
import { registerIpcHandlers } from './ipc/register'

let mainWindow: BrowserWindow | null = null
let logSink: FileLogSink | null = null

// One running instance only: two instances would race on state.json.
if (!app.requestSingleInstanceLock()) {
  app.quit()
}

const userData = app.getPath('userData')
logSink = new FileLogSink(join(userData, 'logs'))
const logger = new Logger(logSink, is.dev ? 'debug' : 'info')
const state = new StateService(new JsonStore<AppState>(join(userData, 'state.json'), defaultState))

function applyProductionCsp(): void {
  // Dev mode needs relaxed rules for Vite's HMR client; packaged builds get the strict policy.
  if (is.dev) return
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
        ]
      }
    })
  })
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    show: false,
    title: 'HumanCode Studio',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // The renderer may never open new windows or navigate away from the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const allowed = is.dev && process.env.ELECTRON_RENDERER_URL && url.startsWith(process.env.ELECTRON_RENDERER_URL)
    if (!allowed) event.preventDefault()
  })

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.whenReady().then(() => {
  applyProductionCsp()
  registerIpcHandlers({ state, logger, getWindow: () => mainWindow })
  logger.info('app.started', { version: app.getVersion(), platform: process.platform })
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  logger.info('app.quitting')
})

app.on('will-quit', () => {
  void logSink?.close()
})
