import { CHORD_LIBRARY, ChordDef } from '../data/chordLibrary'

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

const NOTE_INDEX: Record<string, number> = {}
SHARPS.forEach((n, i) => (NOTE_INDEX[n] = i))
FLATS.forEach((n, i) => (NOTE_INDEX[n] = i))

/** Matches chord symbols such as Em, Cmaj7, D/F#, Bbsus4, Gadd9, F#m7b5. */
const CHORD_RE =
  /^([A-G](?:#|b)?)((?:maj|min|m|dim|aug|sus|add|M)?[0-9]*(?:sus[24]?|add[0-9]+|b5|#5|b9|#9)*)(?:\/([A-G](?:#|b)?))?$/

export interface ParsedChord {
  root: string
  quality: string
  bass?: string
}

export function parseChord(name: string): ParsedChord | null {
  const m = CHORD_RE.exec(name.trim())
  if (!m) return null
  return { root: m[1], quality: m[2] ?? '', bass: m[3] }
}

export function isChord(token: string): boolean {
  return parseChord(token) !== null
}

function shiftNote(note: string, semitones: number, preferFlats: boolean): string {
  const idx = NOTE_INDEX[note]
  if (idx === undefined) return note
  const next = (((idx + semitones) % 12) + 12) % 12
  return (preferFlats ? FLATS : SHARPS)[next]
}

export function transposeChord(name: string, semitones: number, preferFlats = false): string {
  if (semitones % 12 === 0) return name
  const p = parseChord(name)
  if (!p) return name
  const root = shiftNote(p.root, semitones, preferFlats)
  const bass = p.bass ? `/${shiftNote(p.bass, semitones, preferFlats)}` : ''
  return `${root}${p.quality}${bass}`
}

/** Transpose a key label like "Em" or "G". */
export function transposeKey(key: string, semitones: number): string {
  return transposeChord(key, semitones)
}

/**
 * Easier substitutes for chords that trip up beginners. Each keeps the same
 * root and broad colour so the song still sounds right.
 */
export function simplifyChord(name: string): string {
  const p = parseChord(name)
  if (!p) return name
  let q = p.quality
  if (/^(maj7|M7|maj9|add9|add2|6|9|sus2|sus4|sus)$/.test(q)) q = ''
  else if (/^(m7|m9|m6|madd9|min7)$/.test(q)) q = 'm'
  else if (/^(7|9|11|13)$/.test(q)) q = '7'
  else if (q === 'min') q = 'm'
  // Bm is the classic first barre chord: Bm7 is an open-string stand-in.
  if (p.root === 'B' && q === 'm') q = 'm7'
  return `${p.root}${q}`
}

// ── Chord shapes ─────────────────────────────────────────────────────────────
// Movable barre shapes, written low E → high e as fret offsets from the barre
// (null = muted) with the finger for each string.

type Shape = { frets: (number | null)[]; fingers: number[] }

const E_SHAPES: Record<string, Shape> = {
  '': { frets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1] },
  m: { frets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1] },
  '7': { frets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1] },
  m7: { frets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1] },
  sus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1] }
}

const A_SHAPES: Record<string, Shape> = {
  '': { frets: [null, 0, 2, 2, 2, 0], fingers: [0, 1, 2, 3, 4, 1] },
  m: { frets: [null, 0, 2, 2, 1, 0], fingers: [0, 1, 3, 4, 2, 1] },
  '7': { frets: [null, 0, 2, 0, 2, 0], fingers: [0, 1, 3, 1, 4, 1] },
  m7: { frets: [null, 0, 2, 0, 1, 0], fingers: [0, 1, 3, 1, 2, 1] },
  maj7: { frets: [null, 0, 2, 1, 2, 0], fingers: [0, 1, 3, 2, 4, 1] },
  sus4: { frets: [null, 0, 2, 2, 3, 0], fingers: [0, 1, 2, 3, 4, 1] },
  sus2: { frets: [null, 0, 2, 2, 0, 0], fingers: [0, 1, 3, 4, 1, 1] }
}

/** Movable shape family for a chord quality, or null when no shape here fits. */
function shapeFamily(quality: string): string | null {
  // Diminished, augmented and half-diminished chords need their own shapes:
  // better no diagram than a major barre under the wrong name.
  if (/dim|aug|°|ø|\+|b5|#5/.test(quality)) return null
  if (quality in A_SHAPES) return quality
  if (/^(min|m)$/.test(quality)) return 'm'
  if (/^(M7|maj9)$/.test(quality)) return 'maj7'
  if (/^m(7|9|11)/.test(quality)) return 'm7'
  if (/^(7|9|11|13)$/.test(quality)) return '7'
  if (quality.startsWith('m')) return 'm'
  if (quality.startsWith('sus')) return 'sus4'
  return ''
}

function buildBarre(name: string, root: string, quality: string): ChordDef | null {
  const rootIdx = NOTE_INDEX[root]
  if (rootIdx === undefined) return null
  const family = shapeFamily(quality)
  if (family === null) return null
  const options: { shape: Shape; fret: number }[] = []
  const eFret = (rootIdx - NOTE_INDEX.E + 12) % 12
  const aFret = (rootIdx - NOTE_INDEX.A + 12) % 12
  if (E_SHAPES[family]) options.push({ shape: E_SHAPES[family], fret: eFret || 12 })
  if (A_SHAPES[family]) options.push({ shape: A_SHAPES[family], fret: aFret || 12 })
  if (options.length === 0) return null
  const best = options.sort((a, b) => a.fret - b.fret)[0]
  return {
    name,
    displayName: `${name} (barre, fret ${best.fret})`,
    baseFret: best.fret,
    barre: best.fret,
    fingers: best.shape.frets.map((f, i) => ({
      string: 6 - i,
      fret: f === null ? -1 : best.fret + f,
      finger: f === null ? 0 : best.shape.fingers[i]
    }))
  }
}

/** Power chord (root + fifth): the rock/punk stand-in for any chord. */
export function powerChord(name: string): string {
  const p = parseChord(name)
  return p ? `${p.root}5` : name
}

function powerDef(name: string, root: string): ChordDef | null {
  const rootIdx = NOTE_INDEX[root]
  if (rootIdx === undefined) return null
  const eFret = (rootIdx - NOTE_INDEX.E + 12) % 12
  const aFret = (rootIdx - NOTE_INDEX.A + 12) % 12
  const useE = eFret <= aFret
  const fret = useE ? eFret : aFret
  // Root on low E (strings 6-5-4) or on A (strings 5-4-3); other strings muted.
  const rootString = useE ? 6 : 5
  const fingers = [6, 5, 4, 3, 2, 1].map((string) => {
    const off = rootString - string // 0 = root, 1 = fifth, 2 = octave
    if (off < 0 || off > 2) return { string, fret: -1, finger: 0 }
    const f = fret + (off === 0 ? 0 : 2)
    return { string, fret: f, finger: (fret === 0 ? [0, 1, 2] : [1, 3, 4])[off] }
  })
  return { name, displayName: `${root} power chord`, baseFret: Math.max(1, fret), fingers }
}

/** Parse "x5400x" or "x-10-12-12-x-x" into six frets (low E first), -1 = muted. */
export function parseFrets(frets: string): number[] | null {
  const s = frets.trim().toLowerCase()
  const parts = s.includes('-') || s.includes(' ') ? s.split(/[-\s]+/) : s.split('')
  if (parts.length !== 6) return null
  const nums = parts.map((p) => (p === 'x' ? -1 : /^\d+$/.test(p) ? parseInt(p, 10) : NaN))
  return nums.some((n) => Number.isNaN(n) || n > 24) ? null : nums
}

/** Diagram from an exact shape, with fingers assigned low fret to high. */
export function defFromFrets(name: string, frets: string): ChordDef | null {
  const nums = parseFrets(frets)
  if (!nums) return null
  const fretted = nums.filter((n) => n > 0)
  const lowest = fretted.length ? Math.min(...fretted) : 1
  const highest = fretted.length ? Math.max(...fretted) : 1
  const baseFret = highest <= 5 ? 1 : lowest
  const order = nums
    .map((n, i) => ({ n, i }))
    .filter((x) => x.n > 0)
    .sort((a, b) => a.n - b.n || a.i - b.i)
  const finger: Record<number, number> = {}
  order.forEach((x, k) => (finger[x.i] = Math.min(4, k + 1)))
  return {
    name,
    displayName: `${name} (as played: ${frets})`,
    baseFret,
    fingers: nums.map((n, i) => ({ string: 6 - i, fret: n, finger: n > 0 ? finger[i] : 0 }))
  }
}

/**
 * Diagram for any chord name: the hand-written library first, then a movable
 * barre shape. Returns null when no shape fits (show the name only).
 */
export function getChordDef(name: string, voicings?: Record<string, string>): ChordDef | null {
  const custom = voicings?.[name]
  if (custom) {
    const def = defFromFrets(name, custom)
    if (def) return def
  }
  if (CHORD_LIBRARY[name]) return CHORD_LIBRARY[name]
  const p = parseChord(name)
  if (!p) return null
  if (p.quality === '5') return powerDef(name, p.root)
  // Slash chord without its own entry: fall back to the plain chord shape.
  const plain = `${p.root}${p.quality}`
  if (p.bass && CHORD_LIBRARY[plain]) return { ...CHORD_LIBRARY[plain], name }
  // Enharmonic spelling (e.g. Bb ↔ A#) may exist in the library.
  const alt = SHARPS[NOTE_INDEX[p.root]] === p.root ? FLATS[NOTE_INDEX[p.root]] : SHARPS[NOTE_INDEX[p.root]]
  if (CHORD_LIBRARY[`${alt}${p.quality}`]) return { ...CHORD_LIBRARY[`${alt}${p.quality}`], name }
  return buildBarre(name, p.root, p.quality)
}
