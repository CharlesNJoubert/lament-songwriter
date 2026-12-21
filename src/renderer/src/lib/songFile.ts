import { SongData } from '../types/song'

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

/**
 * Read a song file (or a bare song object) and return it with a fresh id, so
 * importing never overwrites a song already in the app. Throws a readable
 * error when the file isn't a song.
 */
export function parseSongJson(text: string): SongData {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not a song file (it is not valid JSON).')
  }
  const raw = (data as Partial<SongFile>)?.format === 'geetar-song' ? (data as SongFile).song : data
  const s = raw as Partial<SongData>
  const ok =
    s &&
    typeof s.title === 'string' &&
    typeof s.lyrics === 'string' &&
    typeof s.tempo === 'number' &&
    Array.isArray(s.timeSignature) &&
    Array.isArray(s.measures) &&
    Array.isArray(s.strummingPatterns)
  if (!ok) throw new Error('That file is not a Geetar Practise song.')
  return {
    ...(s as SongData),
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    videoIds: Array.isArray(s.videoIds) ? s.videoIds : [],
    chordProgression: Array.isArray(s.chordProgression) ? s.chordProgression : []
  }
}

/** Save a song file: desktop asks where; elsewhere it downloads. */
export async function exportSong(song: SongData): Promise<string | null> {
  const json = songToJson(song)
  const name = songFileName(song)
  if (window.api?.exportSong) {
    const res = await window.api.exportSong(name, json)
    return res.ok ? res.path ?? name : null
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.json` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return `${name}.json`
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
