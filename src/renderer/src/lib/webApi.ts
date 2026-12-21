import { GoogleGenerativeAI } from '@google/generative-ai'
import { analyseVideo, youtubeId } from '../../../main/videoAnalysis'
import { NO_KEY, buildPrompt, friendlyError } from '../../../main/aiShared'
import { AppSettings, LyricChunk, LyricRequest, SettingsPatch } from '../types/ipc'

/**
 * The app's bridge (`window.api`) for builds without Electron: the Android app.
 * Gemini is called straight from the device; the key lives in this app's own
 * storage on the phone.
 */

const STORE = 'geetar-settings'
const DEFAULT_MODEL = 'gemini-flash-latest'

interface Stored {
  googleKey?: string
  model?: string
}

const read = (): Stored => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '{}')
  } catch {
    return {}
  }
}

const settings = (): AppSettings => {
  const s = read()
  return {
    hasGoogleKey: !!s.googleKey,
    keySource: s.googleKey ? 'settings' : null,
    model: s.model || DEFAULT_MODEL,
    defaultModel: DEFAULT_MODEL,
    encryptionAvailable: false
  }
}

const chunkListeners = new Set<(c: LyricChunk) => void>()
const emit = (c: LyricChunk) => chunkListeners.forEach((cb) => cb(c))

export function installWebApi(): void {
  window.api = {
    getSettings: async () => settings(),
    saveSettings: async (patch: SettingsPatch) => {
      const s = read()
      if (patch.googleKey === null || patch.googleKey === '') delete s.googleKey
      else if (patch.googleKey) s.googleKey = patch.googleKey.trim()
      if (patch.model === null || patch.model === '') delete s.model
      else if (patch.model) s.model = patch.model.trim()
      localStorage.setItem(STORE, JSON.stringify(s))
      return settings()
    },

    analyseVideo: async (url: string) => {
      const { googleKey, model } = read()
      if (!googleKey) return { ok: false, error: NO_KEY }
      const id = youtubeId(url)
      if (!id) return { ok: false, error: 'That does not look like a YouTube link. Paste the full video URL.' }
      const requested = model || DEFAULT_MODEL
      try {
        const out = await analyseVideo(googleKey, requested, id)
        return { ok: true, videoId: id, analysis: out.analysis, model: out.model, requestedModel: requested }
      } catch (err) {
        return { ok: false, error: friendlyError(err) }
      }
    },

    generateLyrics: async (req: LyricRequest) => {
      const { googleKey, model } = read()
      if (!googleKey) return emit({ type: 'error', error: NO_KEY })
      try {
        const gm = new GoogleGenerativeAI(googleKey).getGenerativeModel({ model: model || DEFAULT_MODEL })
        const result = await gm.generateContentStream(buildPrompt(req))
        for await (const chunk of result.stream) {
          const text = chunk.text()
          if (text) emit({ type: 'delta', text })
        }
        emit({ type: 'done' })
      } catch (err) {
        emit({ type: 'error', error: friendlyError(err) })
      }
    },
    onLyricsChunk: (cb) => {
      chunkListeners.add(cb)
      return () => chunkListeners.delete(cb)
    },

    // No native file dialogs here: songFile.ts falls back to a file picker.
    openExternal: (url: string) => {
      window.open(url, '_blank')
    }
  }
}
