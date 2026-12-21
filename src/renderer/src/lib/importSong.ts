import { Measure, NoteVF, SongData, StrummingPattern, TabNote } from '../types/song'
import { VideoAnalysis } from '../types/ipc'
import { chordsInChart, parseChart } from './chart'
import { getChordDef, parseFrets } from './chords'

const NOTE_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']
// MIDI pitch of each open string in standard tuning, indexed by string number.
const OPEN_MIDI: Record<number, number> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 }

/** Semitone offset of each string for common tunings described in words. */
export function tuningOffsets(tuning = ''): Record<number, number> {
  const t = tuning.toLowerCase()
  const all = (n: number) => ({ 1: n, 2: n, 3: n, 4: n, 5: n, 6: n })
  if (/drop\s*d/.test(t)) return { ...all(0), 6: -2 }
  if (/whole.?step|full.?step|d standard|\bd\s*g\s*c\s*f\s*a\s*d\b/.test(t)) return all(-2)
  if (/half.?step|e♭|eb standard|e flat/.test(t)) return all(-1)
  return all(0)
}

function vfKey(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}/${Math.floor(midi / 12) - 1}`
}

function toVF(tab: TabNote[], tuning: string, capo: number): NoteVF[] {
  const off = tuningOffsets(tuning)
  return tab.map((n) => ({
    keys: n.positions.map((p) => vfKey(OPEN_MIDI[p.str] + off[p.str] + capo + p.fret)),
    duration: n.duration
  }))
}

/** A simple four-note arpeggio of a chord, used when the video gave no tab. */
function arpeggio(chordName: string): TabNote[] {
  const def = getChordDef(chordName)
  if (!def) return [{ positions: [{ str: 5, fret: 0 }], duration: 'w' }]
  const played = def.fingers.filter((f) => f.fret >= 0).sort((a, b) => b.string - a.string)
  const bass = played[0]
  const top = played.slice(-3)
  return [bass, ...top].map((f) => ({ positions: [{ str: f.string, fret: f.fret }], duration: 'q' }))
}

export function songFromAnalysis(a: VideoAnalysis, videoId: string, model?: string): SongData {
  const id = Date.now().toString(36)
  const [num, den] = (a.timeSignature || '4/4').split('/').map((n) => parseInt(n, 10))
  const timeSignature: [number, number] = [num || 4, den || 4]
  const capo = Math.max(0, Math.round(a.capo || 0))
  const sections = parseChart(a.chart, a.title)
  const chords = chordsInChart(sections)

  let measures: Measure[]
  if (a.tabs?.length) {
    let lastSection = ''
    measures = a.tabs.map((bar, i) => {
      const tabNotes: TabNote[] = bar.notes
        .filter((n) => n.string >= 1 && n.string <= 6 && n.fret >= 0)
        .map((n) => ({ positions: [{ str: n.string, fret: n.fret }], duration: n.duration }))
      const label = bar.section && bar.section !== lastSection ? bar.section : undefined
      lastSection = bar.section
      return {
        id: `${id}-m${i}`,
        chordName: bar.chord,
        sectionLabel: label,
        tabNotes,
        notesVF: toVF(tabNotes, a.tuning, capo)
      }
    })
  } else {
    measures = sections.flatMap((s, si) => {
      const inSection = chordsInChart([s]).slice(0, 4)
      return inSection.map((chord, i) => {
        const tabNotes = arpeggio(chord)
        return {
          id: `${id}-m${si}-${i}`,
          chordName: chord,
          sectionLabel: i === 0 ? s.label : undefined,
          tabNotes,
          notesVF: toVF(tabNotes, a.tuning, capo)
        }
      })
    })
  }

  const strummingPatterns: StrummingPattern[] = (a.strummingPatterns ?? [])
    .filter((p) => p.beats?.length)
    .map((p) => ({
      name: p.name,
      beats: p.beats.map((b) => ({
        direction: b.direction,
        accent: b.accent ? 'accent' : 'normal',
        subdivision: b.subdivision
      }))
    }))

  const voicings: Record<string, string> = {}
  for (const v of a.chordShapes ?? []) if (v.name && parseFrets(v.frets)) voicings[v.name] = v.frets

  const sectionTimes: Record<string, number> = {}
  for (const s of a.sections ?? []) if (!(s.name in sectionTimes)) sectionTimes[s.name] = s.startSeconds

  return {
    id,
    title: a.title || 'Imported song',
    artist: a.artist || undefined,
    key: a.key || chords[0] || 'C',
    tempo: Math.round(a.tempo) || 90,
    timeSignature,
    capo,
    tuning: a.tuning || 'Standard',
    difficulty: a.difficulty || undefined,
    notes: a.notes || undefined,
    chordProgression: chords.slice(0, 8),
    measures,
    strummingPatterns,
    lyrics: a.chart,
    videoIds: [videoId],
    sectionTimes,
    voicings,
    transcribedBy: model
  }
}
