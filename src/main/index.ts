import 'dotenv/config'
import { app, shell, BrowserWindow, ipcMain, session } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerIpcHandlers } from './ipcHandlers'
import { readFileSync } from 'fs'

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#181512',
      symbolColor: '#a3978a',
      height: 36
    },
    ...(process.platform === 'linux'
      ? { icon: join(__dirname, '../../resources/icon.png') }
      : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

}

// `--import-song <file.json>` (e.g. `open -a "Geetar Practise" --args --import-song x.json`):
// the page asks for it once it is ready (song:takePending), so nothing is
// sent before it is listening.
let pendingSong: string | null = (() => {
  const flag = process.argv.indexOf('--import-song')
  const file = flag >= 0 ? process.argv[flag + 1] : undefined
  if (!file) return null
  try {
    return readFileSync(file, 'utf8')
  } catch (err) {
    console.error('Could not read song file', file, err)
    return null
  }
})()
ipcMain.handle('song:takePending', () => {
  const s = pendingSong
  pendingSong = null
  return s
})

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.geetar-practise')

  // YouTube refuses embedded players that arrive without a Referer ("Video
  // player configuration error 153"). The packaged app loads from file://,
  // which sends none, so give YouTube's requests one. Dev (localhost) already
  // sends its own and is left alone.
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['https://*.youtube.com/*', 'https://*.youtube-nocookie.com/*', 'https://*.ytimg.com/*', 'https://*.googlevideo.com/*'] },
    (details, callback) => {
      const headers = details.requestHeaders
      if (!headers['Referer'] && !headers['referer']) headers['Referer'] = 'https://geetarpractise.app/'
      callback({ requestHeaders: headers })
    }
  )

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerIpcHandlers()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
