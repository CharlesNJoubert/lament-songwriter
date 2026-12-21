export type PanelId = 'practise' | 'settings' | 'tabs' | 'sheet' | 'chords' | 'strumming' | 'videos' | 'lyrics' | 'theory' | 'fingerpicking'

export interface SongData {
  id: string
  title: string
  key: string
  timeSignature: [number, number]
  tempo: number
  measures: Measure[]
  chordProgression: string[]
  strummingPatterns: StrummingPattern[]
  lyrics: string
  videoIds: string[]
  /** Optional details, filled in when a song is imported from a video. */
  artist?: string
  capo?: number
  tuning?: string
  difficulty?: string
  notes?: string
  /** Section name → start time in seconds within videoIds[0]. */
  sectionTimes?: Record<string, number>
  /** Chord name → exact shape from the video, low E to high e, e.g. "x5400x". */
  voicings?: Record<string, string>
  /** How the song was imported, e.g. "gemini-flash-latest". */
  transcribedBy?: string
}

export interface Measure {
  id: string
  chordName: string
  notesVF: NoteVF[]
  tabNotes: TabNote[]
  sectionLabel?: string
}

export interface NoteVF {
  keys: string[]
  duration: string
}

export interface TabNote {
  positions: Array<{ str: number; fret: number }>
  duration: string
}

export type StrumDirection = 'down' | 'up' | 'muted' | 'rest'
export type StrumAccent = 'normal' | 'accent'

export interface StrumBeat {
  subdivision: '4' | '8' | '16'
  direction: StrumDirection
  accent: StrumAccent
}

export interface StrummingPattern {
  name: string
  beats: StrumBeat[]
}
