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

export type LyricTaskType = 'improve' | 'next-line' | 'rhyme' | 'full-verse'

export interface AppSettings {
  hasGoogleKey: boolean
  keySource: 'settings' | 'env' | null
  model: string
  defaultModel: string
  encryptionAvailable: boolean
}

export interface SettingsPatch {
  googleKey?: string | null
  model?: string | null
}

/** Mirrors VideoAnalysis in src/main/videoAnalysis.ts. */
export interface VideoAnalysis {
  title: string
  artist: string
  key: string
  tempo: number
  timeSignature: string
  capo: number
  tuning: string
  difficulty: string
  chart: string
  strummingPatterns: {
    name: string
    beats: { direction: 'down' | 'up' | 'muted' | 'rest'; accent: boolean; subdivision: '4' | '8' | '16' }[]
  }[]
  tabs: {
    section: string
    chord: string
    notes: { string: number; fret: number; duration: 'w' | 'h' | 'q' | '8' | '16' }[]
  }[]
  sections: { name: string; startSeconds: number }[]
  chordShapes?: { name: string; frets: string }[]
  notes: string
}

export type AnalyseResult =
  | { ok: true; videoId: string; analysis: VideoAnalysis; model: string; requestedModel: string }
  | { ok: false; error: string }
