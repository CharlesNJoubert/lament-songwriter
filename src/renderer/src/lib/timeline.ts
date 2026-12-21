import { ChartSection } from './chart'

/**
 * The chart as a sequence of timed chord changes, measured in eighth notes so
 * it lines up with the metronome's steps.
 */
export interface ChordEvent {
  /** Matches the data-chord attribute on the sheet: "sectionId:line:segment". */
  key: string
  sectionId: string
  chord: string
  /** Start, in eighths from the top of the song. */
  start: number
  /** Length in eighths. */
  len: number
}

export function chordKey(sectionId: string, line: number, segment: number): string {
  return `${sectionId}:${line}:${segment}`
}

export function buildTimeline(sections: ChartSection[], stepsPerBar: number, eighthsPerBeat: number): ChordEvent[] {
  const events: ChordEvent[] = []
  let t = 0
  for (const s of sections)
    s.lines.forEach((line, li) =>
      line.segments.forEach((g, gi) => {
        if (!g.chord) return
        const len = g.beats ? Math.max(0.5, Math.round(g.beats * eighthsPerBeat * 2) / 2) : stepsPerBar
        events.push({ key: chordKey(s.id, li, gi), sectionId: s.id, chord: g.chord, start: t, len })
        t += len
      })
    )
  return events
}

/** Index of the event sounding at `pos` (eighths), or -1 before the start / after the end. */
export function eventAt(events: ChordEvent[], pos: number): number {
  let lo = 0
  let hi = events.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const e = events[mid]
    if (pos < e.start) hi = mid - 1
    else if (pos >= e.start + e.len) lo = mid + 1
    else return mid
  }
  return -1
}

/** First and last event of the section an event belongs to. */
export function sectionRange(events: ChordEvent[], index: number): [number, number] {
  const id = events[index]?.sectionId
  let a = index
  let b = index
  while (a > 0 && events[a - 1].sectionId === id) a--
  while (b < events.length - 1 && events[b + 1].sectionId === id) b++
  return [a, b]
}
