import { ElectronAPI } from '@electron-toolkit/preload'
import type { AppSettings, AnalyseResult, SettingsPatch } from '../renderer/src/types/ipc'

export interface LyricRequest {
  context: string
  prompt: string
  key?: string
  tempo?: number
  moods?: string[]
}

export interface LyricChunk {
  type: 'delta' | 'done' | 'error'
  text?: string
  error?: string
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      generateLyrics: (req: LyricRequest) => Promise<void>
      onLyricsChunk: (cb: (chunk: LyricChunk) => void) => () => void
      openExternal: (url: string) => void
      getSettings: () => Promise<AppSettings>
      saveSettings: (patch: SettingsPatch) => Promise<AppSettings>
      analyseVideo: (url: string) => Promise<AnalyseResult>
      /** Save a song as a .json file (asks where). */
      exportSong?: (name: string, json: string) => Promise<{ ok: boolean; path?: string }>
      /** Pick a song .json file; resolves to its text, or null if cancelled. */
      importSongFile?: () => Promise<string | null>
      /** A song handed to the app at launch (desktop: --import-song), once; null if none. */
      takePendingSong?: () => Promise<string | null>
    }
  }
}
