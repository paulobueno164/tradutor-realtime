import { app, BrowserWindow, session, shell } from 'electron'
import { join } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { registerIpcHandlers } from './ipc'
import { setMainWindow, unregisterAll } from './pttHotkeys'
import { resolveSelectedSource } from './loopbackSources'

loadEnv({ override: true })
loadEnv({ path: join(app.getAppPath(), '.env'), override: true })

function setupDisplayMediaHandler(): void {
  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    void resolveSelectedSource()
      .then(source => {
        if (!source) {
          console.warn('[loopback] getDisplayMedia chamado sem fonte selecionada — cancelando')
          callback({})
          return
        }
        const ownTitles = BrowserWindow.getAllWindows().map(w => w.getTitle())
        if (source.id.startsWith('window:') && ownTitles.includes(source.name)) {
          console.warn(
            '[loopback] tentativa de capturar a própria janela do Tradutor bloqueada:',
            source.name
          )
          callback({})
          return
        }
        console.log('[loopback] capturando fonte:', source.id, source.name)
        callback({ video: source, audio: 'loopback' })
      })
      .catch(err => {
        console.error('[loopback] falha ao resolver fonte:', err)
        callback({})
      })
  })
}

let mainWindow: BrowserWindow | null = null

function createMainWindow(): void {
  const iconPath = app.isPackaged
    ? join(process.resourcesPath, 'icon.ico')
    : join(__dirname, '../../resources/icon.ico')
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#0e0f13',
    autoHideMenuBar: true,
    title: 'Tradutor Realtime',
    icon: iconPath,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  setMainWindow(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    mainWindow.loadURL(devUrl)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    setMainWindow(null)
    mainWindow = null
  })
}

app.whenReady().then(() => {
  setupDisplayMediaHandler()
  registerIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  unregisterAll()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  unregisterAll()
})
