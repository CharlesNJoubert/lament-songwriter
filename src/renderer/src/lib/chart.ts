import { isChord } from './chords'

/**
 * Lyrics double as a chord chart: put a chord in square brackets right before
 * the syllable where it changes, e.g. "[Em]How long will you [Cmaj7]forget me".
 * A line that is only a label ("Verse 1:" or "[Chorus]") starts a section.
 *
 * Each chord lasts one bar unless it says otherwise: "[Em:2]" lasts two beats,
 * "[D:6]" six. The metronome uses these lengths to move through the chart.
 */

export interface Segment {
  chord?: string
  /** Length in counted beats when the chart gives one ("[Em:2]"); otherwise one bar. */
  beats?: number
  text: string
}

export interface ChartLine {
  segments: Segment[]
  hasChords: boolean
}

export interface ChartSection {
  id: string
  label: string
  lines: ChartLine[]
}

const BRACKET_RE = /\[([^\]]+)\]/g

/** "Em" or "Em:2" (two beats) → chord and optional length; null if not a chord. */
export function parseChordToken(token: string): { chord: string; beats?: number } | null {
  const m = /^(.+?)(?:\s*:\s*(\d+(?:\.\d+)?))?$/.exec(token.trim())
  if (!m || !isChord(m[1])) return null
  const beats = m[2] ? parseFloat(m[2]) : undefined
  return { chord: m[1], beats: beats && beats > 0 ? beats : undefined }
}

const SECTION_WORD =
  /^(the\s+)?(intro|verse|pre[- ]?chorus|chorus|post[- ]?chorus|refrain|hook|bridge|middle 8|breakdown|break|turn|turnaround|interlude|instrumental|solo|riff|outro|ending|coda|tag|vamp|playthrough)\b/i

function sectionLabel(line: string): string | null {
  const t = line.trim()
  const bracket = /^\[([^\]]+)\]$/.exec(t)
  if (bracket && !parseChordToken(bracket[1])) return bracket[1].trim()
  // "Verse 4 (The Turn):" or "Chorus 2 & Outro:". Only lines that start with a
  // section word count, so a lyric ending in a colon stays a lyric.
  const colon = /^([A-Za-z][A-Za-z0-9 \-'()&/.,]{0,40}):$/.exec(t)
  if (colon && !SECTION_WORD.test(colon[1])) return null
  if (colon) return colon[1].trim()
  return null
}

export function parseLine(line: string): ChartLine {
  const segments: Segment[] = []
  let last = 0
  let pending: { chord: string; beats?: number } | undefined
  let hasChords = false
  for (const m of line.matchAll(BRACKET_RE)) {
    const token = parseChordToken(m[1])
    if (!token) continue
    const text = line.slice(last, m.index)
    if (text || pending) segments.push({ chord: pending?.chord, beats: pending?.beats, text })
    pending = token
    hasChords = true
    last = (m.index ?? 0) + m[0].length
  }
  const tail = line.slice(last)
  if (tail || pending) segments.push({ chord: pending?.chord, beats: pending?.beats, text: tail })
  return { segments, hasChords }
}

export function parseChart(lyrics: string, title?: string): ChartSection[] {
  const sections: ChartSection[] = []
  let current: ChartSection | null = null
  const lines = lyrics.replace(/\r\n/g, '\n').split('\n')

  lines.forEach((raw, i) => {
    // Skip a leading title line that repeats the song title.
    if (i === 0 && title && raw.trim() === title.trim()) return
    const label = sectionLabel(raw)
    if (label) {
      current = { id: `s${sections.length}`, label, lines: [] }
      sections.push(current)
      return
    }
    if (!current) {
      if (!raw.trim()) return
      current = { id: `s${sections.length}`, label: '', lines: [] }
      sections.push(current)
    }
    current.lines.push(parseLine(raw))
  })

  // Drop trailing blank lines inside each section.
  for (const s of sections) {
    while (s.lines.length && s.lines[s.lines.length - 1].segments.every((g) => !g.text.trim() && !g.chord)) {
      s.lines.pop()
    }
  }
  return sections.filter((s) => s.lines.length > 0 || s.label)
}

/** Unique chords in order of first appearance. */
export function chordsInChart(sections: ChartSection[]): string[] {
  const seen = new Set<string>()
  for (const s of sections)
    for (const l of s.lines)
      for (const g of l.segments) if (g.chord) seen.add(g.chord)
  return [...seen]
}

/** Lyrics with chord markers removed (for the AI assistant and word counts). */
export function stripChords(lyrics: string): string {
  return lyrics.replace(BRACKET_RE, (whole, token: string) => (parseChordToken(token) ? '' : whole))
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Video start time for a chart section. The AI's timestamp names rarely match
 * the chart exactly ("Chorus" vs "Chorus 1", "Chorus 2 & Outro"), so match
 * loosely: exact, then same name ignoring numbers, then one containing the other.
 */
export function timeForSection(label: string, times?: Record<string, number>): number | undefined {
  if (!times || !label) return undefined
  const entries = Object.entries(times).map(([k, v]) => [norm(k), v] as const)
  const l = norm(label)
  const base = l.replace(/\s*\d+$/, '')
  return (
    entries.find(([k]) => k === l)?.[1] ??
    entries.find(([k]) => k.startsWith(l) || k.includes(` ${l}`))?.[1] ??
    entries.find(([k]) => k.replace(/\s*\d+$/, '') === base)?.[1] ??
    entries.find(([k]) => k.startsWith(base) || k.includes(base))?.[1]
  )
}
