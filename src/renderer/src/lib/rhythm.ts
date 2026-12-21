import { StrumBeat, StrummingPattern } from '../types/song'

/** How the metronome counts a bar, in eighth-note steps. */
export interface Meter {
  stepsPerBar: number
  /** Seconds per eighth note at the given tempo. */
  stepSeconds: (bpm: number) => number
  /** Steps that get a beat click (the rest are "&"s). */
  isBeat: (step: number) => boolean
  compound: boolean
  /** Eighth notes per counted beat: 2 in x/4, 3 in x/8, 4 in x/2. */
  eighthsPerBeat: number
}

export function meterFor([num, den]: [number, number]): Meter {
  if (den === 8) {
    // Compound time (6/8, 9/8, 12/8): the tempo counts dotted quarters.
    return {
      stepsPerBar: num,
      stepSeconds: (bpm) => 60 / bpm / 3,
      isBeat: (s) => s % 3 === 0,
      compound: true,
      eighthsPerBeat: 3
    }
  }
  if (den === 2) {
    // Cut time (2/2, 3/2): the tempo counts half notes.
    return {
      stepsPerBar: num * 4,
      stepSeconds: (bpm) => 60 / bpm / 4,
      isBeat: (s) => s % 4 === 0,
      compound: false,
      eighthsPerBeat: 4
    }
  }
  return {
    stepsPerBar: num * 2,
    stepSeconds: (bpm) => 60 / bpm / 2,
    isBeat: (s) => s % 2 === 0,
    compound: false,
    eighthsPerBeat: 2
  }
}

/** Length of a strum in eighth notes. */
export function beatLength(b: StrumBeat): number {
  return b.subdivision === '4' ? 2 : b.subdivision === '16' ? 0.5 : 1
}

/** Start position (in eighths) of every strum in the pattern. */
export function beatStarts(p: StrummingPattern): number[] {
  let pos = 0
  return p.beats.map((b) => {
    const start = pos
    pos += beatLength(b)
    return start
  })
}

/**
 * Spoken count for a position in eighths: "1 & 2 &" in x/4, "1 2 3 4 5 6" in
 * compound x/8, and "1 e & a" across each half-note beat in x/2.
 */
export function countLabel(pos: number, eighthsPerBeat: number): string {
  if (eighthsPerBeat === 3) return Number.isInteger(pos) ? String(pos + 1) : '&'
  const beat = Math.floor(pos / eighthsPerBeat) + 1
  const frac = (pos % eighthsPerBeat) / eighthsPerBeat // 0, ¼, ½, ¾ of the beat
  if (frac === 0) return String(beat)
  if (frac === 0.5) return '&'
  return frac < 0.5 ? 'e' : 'a'
}

/**
 * Index of the strum sounding now, or -1. `step` counts eighths since the
 * metronome started (not since the bar began), so patterns longer or shorter
 * than one bar keep their own cycle.
 */
export function activeBeat(p: StrummingPattern, step: number): number {
  if (step < 0) return -1
  const total = p.beats.reduce((n, b) => n + beatLength(b), 0) || 1
  const pos = step % total
  const starts = beatStarts(p)
  for (let i = starts.length - 1; i >= 0; i--) if (pos >= starts[i]) return i
  return -1
}

/** Pick the pattern whose name mentions the section ("Chorus strum" for "Chorus 2"). */
export function patternForSection(patterns: StrummingPattern[], section: string): StrummingPattern | undefined {
  const base = section.toLowerCase().replace(/\s*\d+$/, '').trim()
  if (!base) return undefined
  return patterns.find((p) => p.name.toLowerCase().includes(base))
}
