import { Capacitor } from '@capacitor/core'
import { Measure, SongData, StrumBeat, StrummingPattern, TabNote } from '../types/song'

/** A song saved as a file, to move it between computers and the phone. */
interface SongFile {
  format: 'geetar-song'
  version: 1
  song: SongData
}

export function songToJson(song: SongData): string {
  const file: SongFile = { format: 'geetar-song', version: 1, song }
  return JSON.stringify(file, null, 2)
}

export function songFileName(song: SongData): string {
  return [song.title || 'Untitled song', song.artist].filter(Boolean).join(' - ')
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d)
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

const DURATIONS = new Set(['w', 'h', 'q', '8', '16', 'wd', 'hd', 'qd', '8d'])
const DIRECTIONS = new Set(['down', 'up', 'muted', 'rest'])
const SUBDIVISIONS = new Set(['4', '8', '16'])

function cleanTabNotes(v: unknown): TabNote[] {
  if (!Array.isArray(v)) return []
  return v.filter(isObj).flatMap((n) => {
    const positions = (Array.isArray(n.positions) ? n.positions : [])
      .filter(isObj)
      .map((p) => ({ str: num(p.str, 0), fret: num(p.fret, -1) }))
      .filter((p) => p.str >= 1 && p.str <= 6 && p.fret >= 0 && p.fret <= 24)
    const duration = str(n.duration, 'q')
    return positions.length ? [{ positions, duration: DURATIONS.has(duration) ? duration : 'q' }] : []
  })
}

function cleanMeasures(v: unknown): Measure[] {
  if (!Array.isArray(v)) return []
  return v.filter(isObj).map((m, i) => ({
    id: str(m.id, `m${i}`),
    chordName: str(m.chordName),
    sectionLabel: typeof m.sectionLabel === 'string' ? m.sectionLabel : undefined,
    tabNotes: cleanTabNotes(m.tabNotes),
    notesVF: (Array.isArray(m.notesVF) ? m.notesVF : [])
      .filter(isObj)
      .map((n) => ({ keys: strArr(n.keys), duration: str(n.duration, 'q') }))
      .filter((n) => n.keys.length > 0)
  }))
}

function cleanPatterns(v: unknown): StrummingPattern[] {
  if (!Array.isArray(v)) return []
  return v.filter(isObj).flatMap((p) => {
    const beats: StrumBeat[] = (Array.isArray(p.beats) ? p.beats : []).filter(isObj).map((b) => ({
      direction: (DIRECTIONS.has(str(b.direction)) ? b.direction : 'rest') as StrumBeat['direction'],
      accent: b.accent === 'accent' ? 'accent' : 'normal',
      subdivision: (SUBDIVISIONS.has(str(b.subdivision)) ? b.subdivision : '8') as StrumBeat['subdivision']
    }))
    return beats.length ? [{ name: str(p.name, 'Pattern'), beats }] : []
  })
}

function cleanRecord<T>(v: unknown, keep: (x: unknown) => x is T): Record<string, T> | undefined {
  if (!isObj(v)) return undefined
  const out: Record<string, T> = {}
  for (const [k, x] of Object.entries(v)) if (keep(x)) out[k] = x
  return out
}

/**
 * Read a song file (or a bare song object) and return a clean copy with a
 * fresh id, so importing never overwrites a song already in the app. Every
 * field is checked and bad entries are dropped or defaulted, so a hand-edited
 * or older file can't crash the app later. Throws a readable error when the
 * file isn't a song at all.
 */
export function parseSongJson(text: string): SongData {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not a song file (it is not valid JSON).')
  }
  const raw = isObj(data) && data.format === 'geetar-song' ? data.song : data
  if (!isObj(raw) || typeof raw.title !== 'string' || typeof raw.lyrics !== 'string')
    throw new Error('That file is not a Geetar Practise song.')

  const ts = Array.isArray(raw.timeSignature) ? raw.timeSignature : []
  const top = num(ts[0], 4)
  const bottom = num(ts[1], 4)
  const capo = num(raw.capo, 0)

  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: raw.title,
    lyrics: raw.lyrics,
    key: str(raw.key, 'C'),
    tempo: Math.min(300, Math.max(20, Math.round(num(raw.tempo, 90)))),
    timeSignature: [top >= 1 && top <= 16 ? Math.round(top) : 4, [2, 4, 8].includes(bottom) ? bottom : 4],
    measures: cleanMeasures(raw.measures),
    strummingPatterns: cleanPatterns(raw.strummingPatterns),
    chordProgression: strArr(raw.chordProgression),
    videoIds: strArr(raw.videoIds).filter((id) => /^[\w-]{11}$/.test(id)),
    artist: typeof raw.artist === 'string' ? raw.artist : undefined,
    capo: capo >= 0 && capo <= 12 ? Math.round(capo) : 0,
    tuning: typeof raw.tuning === 'string' ? raw.tuning : undefined,
    difficulty: typeof raw.difficulty === 'string' ? raw.difficulty : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    transcribedBy: typeof raw.transcribedBy === 'string' ? raw.transcribedBy : undefined,
    sectionTimes: cleanRecord(raw.sectionTimes, (x): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0),
    voicings: cleanRecord(raw.voicings, (x): x is string => typeof x === 'string' && x.length <= 40)
  }
}

/**
 * Save a song file. Desktop asks where to save; the Android app writes it to
 * its cache and opens the share sheet (save to Files or Drive, or send it);
 * a plain browser downloads it. Returns a message on success, null if the
 * user cancelled.
 */
export async function exportSong(song: SongData): Promise<string | null> {
  const json = songToJson(song)
  const name = songFileName(song)
  if (window.api?.exportSong) {
    const res = await window.api.exportSong(name, json)
    return res.ok ? `Saved ${res.path ?? name}` : null
  }
  if (Capacitor.isNativePlatform()) {
    // Android's WebView ignores download links, so go through a real file.
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share')
    ])
    const file = await Filesystem.writeFile({
      path: `${name.replace(/[^\w .-]+/g, '-')}.json`,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    })
    try {
      await Share.share({ title: name, files: [file.uri], dialogTitle: 'Save or send this song' })
    } catch {
      return null // share sheet dismissed
    }
    return `Shared ${name}.json`
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.json` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return `Downloaded ${name}.json`
}

/** Pick a song file and return its text, or null if cancelled. */
export async function pickSongFile(): Promise<string | null> {
  if (window.api?.importSongFile) return window.api.importSongFile()
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' })
    input.onchange = () => {
      const f = input.files?.[0]
      if (!f) return resolve(null)
      f.text().then(resolve, () => resolve(null))
    }
    input.click()
  })
}
