import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { getGoogleKey, getModel, getPublicSettings, saveSettings } from './settings'
import { analyseVideo, youtubeId } from './videoAnalysis'
import { LyricRequest, NO_KEY, buildPrompt, friendlyError } from './aiShared'

export function registerIpcHandlers(): void {
  ipcMain.on('shell:openExternal', (_event, url: string) => {
    shell.openExternal(url)
  })

  // Songs travel as .json files between computers and the phone.
  ipcMain.handle('song:export', async (e, name: string, json: string) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const res = await dialog.showSaveDialog(win!, {
      defaultPath: `${name.replace(/[\\/:*?"<>|]+/g, '-')}.json`,
      filters: [{ name: 'Song', extensions: ['json'] }]
    })
    if (res.canceled || !res.filePath) return { ok: false }
    await writeFile(res.filePath, json, 'utf8')
    return { ok: true, path: res.filePath }
  })
  ipcMain.handle('song:importFile', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const res = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'Song', extensions: ['json'] }] })
    if (res.canceled || !res.filePaths[0]) return null
    return readFile(res.filePaths[0], 'utf8')
  })

  ipcMain.handle('settings:get', () => getPublicSettings())
  ipcMain.handle('settings:set', (_e, patch: { googleKey?: string | null; model?: string | null }) =>
    saveSettings(patch)
  )

  ipcMain.handle('video:analyse', async (_e, url: string) => {
    const apiKey = getGoogleKey()
    if (!apiKey) return { ok: false, error: NO_KEY }
    const id = youtubeId(url)
    if (!id) return { ok: false, error: 'That does not look like a YouTube link. Paste the full video URL.' }
    try {
      const { analysis, model } = await analyseVideo(apiKey, getModel(), id)
      return { ok: true, videoId: id, analysis, model, requestedModel: getModel() }
    } catch (err) {
      return { ok: false, error: friendlyError(err) }
    }
  })

  ipcMain.handle('lyrics:generate', async (event, req: LyricRequest) => {
    const apiKey = getGoogleKey()
    if (!apiKey) {
      event.sender.send('lyrics:chunk', { type: 'error', error: NO_KEY })
      return
    }

    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: getModel() })

    try {
      const result = await model.generateContentStream(buildPrompt(req))

      for await (const chunk of result.stream) {
        const text = chunk.text()
        if (text && !event.sender.isDestroyed()) {
          event.sender.send('lyrics:chunk', { type: 'delta', text })
        }
      }

      event.sender.send('lyrics:chunk', { type: 'done' })
    } catch (err) {
      event.sender.send('lyrics:chunk', { type: 'error', error: friendlyError(err) })
    }
  })
}
