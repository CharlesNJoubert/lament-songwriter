import { parseChord } from './chords'

export interface ScaleDef {
  id: string
  name: string
  intervals: number[]
  /** Which kind of key it suits by default. */
  fits: 'minor' | 'major' | 'both'
  tip: string
}

export const SCALES: ScaleDef[] = [
  {
    id: 'minor-pent',
    name: 'Minor pentatonic',
    intervals: [0, 3, 5, 7, 10],
    fits: 'minor',
    tip: 'Five notes, no wrong ones over a minor key. The first scale most players learn for riffs and solos.'
  },
  {
    id: 'major-pent',
    name: 'Major pentatonic',
    intervals: [0, 2, 4, 7, 9],
    fits: 'major',
    tip: 'Bright and open. Sounds sweet over major keys, country and worship songs.'
  },
  {
    id: 'blues',
    name: 'Blues',
    intervals: [0, 3, 5, 6, 7, 10],
    fits: 'both',
    tip: 'Minor pentatonic plus the "blue note". Slide through it, don’t sit on it.'
  },
  {
    id: 'minor',
    name: 'Natural minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    fits: 'minor',
    tip: 'All seven notes of a minor key. Use it for melodies that follow the chords closely.'
  },
  {
    id: 'major',
    name: 'Major',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    fits: 'major',
    tip: 'Do-re-mi. All seven notes of a major key.'
  }
]

const NOTE_INDEX: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11
}
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
// Open string pitch classes, string 6 (low E) to string 1 (high e).
const OPEN = { 6: 4, 5: 9, 4: 2, 3: 7, 2: 11, 1: 4 } as Record<number, number>

export function keyInfo(key: string): { root: string; rootIdx: number; minor: boolean } | null {
  const p = parseChord(key)
  if (!p) return null
  return { root: p.root, rootIdx: NOTE_INDEX[p.root], minor: /^m(?!aj)/.test(p.quality) }
}

/** The pentatonic that suits the key: minor for minor keys, major otherwise. */
export function defaultScale(key: string): string {
  return keyInfo(key)?.minor === false ? 'major-pent' : 'minor-pent'
}

export interface FretNote {
  string: number
  fret: number
  isRoot: boolean
  name: string
}

/** Every scale note on the neck from the nut to `frets`, in shape terms. */
export function scaleNotes(key: string, scaleId: string, frets = 12): FretNote[] {
  const info = keyInfo(key)
  const scale = SCALES.find((s) => s.id === scaleId)
  if (!info || !scale) return []
  const pcs = new Set(scale.intervals.map((i) => (info.rootIdx + i) % 12))
  const out: FretNote[] = []
  for (let string = 6; string >= 1; string--)
    for (let fret = 0; fret <= frets; fret++) {
      const pc = (OPEN[string] + fret) % 12
      if (pcs.has(pc)) out.push({ string, fret, isRoot: pc === info.rootIdx, name: NAMES[pc] })
    }
  return out
}
