import { useEffect, useMemo, useState } from 'react'
import { Measure, TabNote } from '../../types/song'

interface Props {
  measures: Measure[]
  /** Chart section on screen, e.g. "Verse 1"; picks the matching bars. */
  sectionLabel: string
  step: number
  bar: number
  running: boolean
  /** Chord sounding now (from the chart); picks the matching bar. */
  chord?: string
  /** True when chords are moved off the written key, so the tab no longer matches. */
  shifted: boolean
}

// PIMA: thumb on the three bass strings, then one finger per treble string.
const FINGER: Record<number, { letter: string; name: string; color: string }> = {
  6: { letter: 'p', name: 'thumb', color: '#e0a04a' },
  5: { letter: 'p', name: 'thumb', color: '#e0a04a' },
  4: { letter: 'p', name: 'thumb', color: '#e0a04a' },
  3: { letter: 'i', name: 'index', color: '#7fb8d8' },
  2: { letter: 'm', name: 'middle', color: '#7fcfa6' },
  1: { letter: 'a', name: 'ring', color: '#b9a3e3' }
}

const EIGHTHS: Record<string, number> = { w: 8, h: 4, q: 2, '8': 1, '16': 0.5 }
const len = (n: TabNote) => EIGHTHS[n.duration.replace(/[dr]/g, '')] ?? 2

const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()

/** Group bars by the section label that starts them. */
function sectionsOf(measures: Measure[]): { label: string; bars: Measure[] }[] {
  const out: { label: string; bars: Measure[] }[] = []
  for (const m of measures) {
    if (m.sectionLabel || out.length === 0) out.push({ label: m.sectionLabel ?? '', bars: [] })
    out[out.length - 1].bars.push(m)
  }
  return out
}

/** Bars for a chart section: same name ignoring numbers ("Verse 2" → "Verse"), else the first group. */
function barsFor(measures: Measure[], label: string): { label: string; bars: Measure[] } | null {
  const groups = sectionsOf(measures).filter((g) => g.bars.some((b) => b.tabNotes.length))
  if (!groups.length) return null
  const l = norm(label)
  return (
    groups.find((g) => norm(g.label) === l) ??
    (l ? groups.find((g) => norm(g.label) && (l.startsWith(norm(g.label)) || norm(g.label).startsWith(l))) : undefined) ??
    groups[0]
  )
}

const W = 288
const LEFT = 12
const RIGHT = 8
const TOP = 12
const GAP = 13

/** One bar of picking as mini tab, each note coloured by the finger that plays it. */
export default function PickingCard({ measures, sectionLabel, step, bar, running, chord, shifted }: Props) {
  const group = useMemo(() => barsFor(measures, sectionLabel), [measures, sectionLabel])
  const [picked, setPicked] = useState(0)
  useEffect(() => setPicked(0), [group])

  if (!group) return null
  const bars = group.bars.filter((b) => b.tabNotes.length)
  // While playing, show the bar for the chord that is sounding; if the tab has
  // no bar for it, step through the section's bars in time.
  const matching = chord ? bars.findIndex((b) => b.chordName === chord) : -1
  const index = running
    ? matching >= 0
      ? matching
      : bar > 0
        ? (bar - 1) % bars.length
        : 0
    : Math.min(picked, bars.length - 1)
  const measure = bars[index]

  const starts: number[] = []
  let total = 0
  for (const n of measure.tabNotes) {
    starts.push(total)
    total += len(n)
  }
  total = total || 1
  const active = running && step >= 0 ? starts.reduce((a, s, i) => (step >= s && step < s + len(measure.tabNotes[i]) ? i : a), -1) : -1

  const x = (pos: number) => LEFT + 10 + (pos / total) * (W - LEFT - RIGHT - 20)
  const y = (string: number) => TOP + (string - 1) * GAP
  const H = TOP + 5 * GAP + 26

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-200">Picking</h2>
        {group.label && <span className="text-xs text-gray-500">{group.label}</span>}
      </div>

      {bars.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1" role="tablist" aria-label="Bar">
          {bars.map((b, i) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={i === index}
              onClick={() => setPicked(i)}
              disabled={running}
              className={`rounded-md px-2 py-0.5 text-xs transition-colors ${
                i === index ? 'bg-gray-700 text-indigo-200' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              } disabled:cursor-default`}
            >
              {b.chordName}
            </button>
          ))}
        </div>
      )}

      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Picking pattern for ${measure.chordName}`}>
        {[1, 2, 3, 4, 5, 6].map((s) => (
          <g key={s}>
            <text x={2} y={y(s) + 3} fontSize={8} fill="var(--color-gray-600)">
              {['e', 'B', 'G', 'D', 'A', 'E'][s - 1]}
            </text>
            <line x1={LEFT} x2={W - RIGHT} y1={y(s)} y2={y(s)} stroke="var(--color-gray-700)" strokeWidth={0.8} />
          </g>
        ))}
        {measure.tabNotes.map((n, i) => {
          const cx = x(starts[i])
          const on = i === active
          return (
            <g key={i}>
              {on && (
                <rect x={cx - 9} y={TOP - 8} width={18} height={5 * GAP + 16} rx={4} fill="var(--color-indigo-500)" opacity={0.22} />
              )}
              {n.positions.map((p) => (
                <g key={p.str}>
                  <rect x={cx - 6} y={y(p.str) - 6} width={12} height={12} rx={3} fill="var(--color-gray-950)" />
                  <text
                    x={cx}
                    y={y(p.str) + 3.5}
                    fontSize={10}
                    fontWeight={700}
                    textAnchor="middle"
                    fill={FINGER[p.str]?.color ?? 'var(--color-gray-200)'}
                  >
                    {p.fret}
                  </text>
                </g>
              ))}
              <text x={cx} y={H - 4} fontSize={10} textAnchor="middle" fill={on ? 'var(--color-indigo-200)' : 'var(--color-gray-400)'}>
                {[...new Set(n.positions.map((p) => FINGER[p.str]?.letter ?? ''))].join('')}
              </text>
            </g>
          )
        })}
      </svg>

      <p className="mt-2 text-xs leading-relaxed text-gray-500">
        <span style={{ color: FINGER[6].color }}>p</span> thumb,{' '}
        <span style={{ color: FINGER[3].color }}>i</span> index,{' '}
        <span style={{ color: FINGER[2].color }}>m</span> middle,{' '}
        <span style={{ color: FINGER[1].color }}>a</span> ring.{' '}
        {running ? 'The lit column is the note to pick now.' : 'Start the metronome to follow it bar by bar.'}
        {shifted && ' Tab is in the original key, before transpose or capo.'}
      </p>
    </div>
  )
}
