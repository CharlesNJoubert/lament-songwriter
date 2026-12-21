import { StrumBeat, StrummingPattern } from '../types/song'

/** How the metronome counts a bar, in eighth-note steps. */
export interface Meter {
  stepsPerBar: number
  /** Seconds per eighth note at the given tempo. */
  stepSeconds: (bpm: number) => number
  /** Steps that get a beat click (the rest are "&"s). */
  isBeat: (step: number) => boolean
  compound: boolean
}

export function meterFor([num, den]: [number, number]): Meter {
  if (den === 8) {
    // Compound time (6/8, 9/8, 12/8): the tempo counts dotted quarters.
    return {
      stepsPerBar: num,
      stepSeconds: (bpm) => 60 / bpm / 3,
      isBeat: (s) => s % 3 === 0,
      compound: true
    }
  }
  return {
    stepsPerBar: num * 2,
    stepSeconds: (bpm) => 60 / bpm / 2,
    isBeat: (s) => s % 2 === 0,
    compound: false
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

/** Spoken count for a position: "1 & 2 &" in simple time, "1 2 3 4 5 6" in compound. */
export function countLabel(pos: number, compound: boolean): string {
  if (compound) return Number.isInteger(pos) ? String(pos + 1) : '&'
  const beat = Math.floor(pos / 2) + 1
  const frac = pos % 2
  if (frac === 0) return String(beat)
  if (frac === 1) return '&'
  return frac < 1 ? 'e' : 'a'
}

/** Index of the strum sounding at the given metronome step, or -1. */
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
