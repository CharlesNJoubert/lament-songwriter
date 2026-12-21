import { ipcMain, shell } from 'electron'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { getGoogleKey, getModel, getPublicSettings, saveSettings } from './settings'
import { analyseVideo, youtubeId } from './videoAnalysis'

interface LyricRequest {
  context: string
  prompt: string
  key?: string
  tempo?: number
  moods?: string[]
}

const NO_KEY =
  'No Google AI key yet. Open Settings and paste a free key from aistudio.google.com.'

function buildPrompt(req: LyricRequest): string {
  const moods = req.moods?.length ? req.moods.join(', ') : 'melancholic, longing'
  const key = req.key || 'Em'
  const tempo = req.tempo || 80

  return `You are a compassionate lament song lyricist with deep emotional sensitivity. The song is in the key of ${key}, tempo ${tempo} BPM.
Mood: ${moods}.

Current lyrics:
---
${req.context || '(empty — no lyrics written yet)'}
---

Task: ${req.prompt}

Write only the lyric output. No commentary, no explanation, no labels. Just the raw lyrics.`
}

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  // SDK errors read "Error fetching from …/models/x:generateContent: [404 Not Found] …", so
  // match the bracketed status, never bare words that also appear in the URL.
  if (/API key not valid|API_KEY_INVALID|\[40[13]\b/i.test(msg)) return 'Google rejected the API key. Check it in Settings.'
  if (/\[503\b|high demand|overloaded/i.test(msg)) return 'Gemini is busy right now. Try again in a few minutes.'
  if (/\[404\b/.test(msg) && /model/i.test(msg)) return 'That Gemini model is not available. Pick another in Settings.'
  if (/\[429\b|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) return 'Free-tier limit reached. Wait a minute and try again.'
  return msg || 'Unknown error from the AI'
}

export function registerIpcHandlers(): void {
  ipcMain.on('shell:openExternal', (_event, url: string) => {
    shell.openExternal(url)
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
