import { useMemo } from 'react'
import { SCALES, defaultScale, keyInfo, scaleNotes } from '../../lib/scales'

interface Props {
  /** Key in the shapes you are playing (after transpose and capo). */
  shapeKey: string
  scaleId?: string
  onChange: (id: string) => void
}

const FRETS = 12
const W = 288
const H = 112
const LEFT = 14
const TOP = 10
const STR_GAP = 16
const FRET_W = (W - LEFT - 6) / FRETS
const MARKERS = [3, 5, 7, 9]

/** A neck from the nut to fret 12 with every scale note; roots are filled. */
export default function ScaleCard({ shapeKey, scaleId, onChange }: Props) {
  const id = scaleId ?? defaultScale(shapeKey)
  const scale = SCALES.find((s) => s.id === id) ?? SCALES[0]
  const notes = useMemo(() => scaleNotes(shapeKey, scale.id, FRETS), [shapeKey, scale.id])
  const root = keyInfo(shapeKey)?.root ?? shapeKey

  const x = (fret: number) => (fret === 0 ? LEFT - 7 : LEFT + (fret - 0.5) * FRET_W)
  const y = (string: number) => TOP + (string - 1) * STR_GAP

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-200">Scale to play over it</h2>
        <select
          value={scale.id}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-md border border-gray-700 bg-gray-900 px-2 py-1 text-xs text-gray-200"
          aria-label="Scale"
        >
          {SCALES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <p className="mb-2 text-sm text-indigo-200">
        {root} {scale.name.toLowerCase()}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${root} ${scale.name} on the fretboard`}>
        {/* fret markers */}
        {MARKERS.map((f) => (
          <circle key={f} cx={LEFT + (f - 0.5) * FRET_W} cy={TOP + 2.5 * STR_GAP} r={2.5} fill="var(--color-gray-800)" />
        ))}
        <circle cx={LEFT + 11.5 * FRET_W} cy={TOP + 1.5 * STR_GAP} r={2.5} fill="var(--color-gray-800)" />
        <circle cx={LEFT + 11.5 * FRET_W} cy={TOP + 3.5 * STR_GAP} r={2.5} fill="var(--color-gray-800)" />
        {/* nut + frets */}
        {Array.from({ length: FRETS + 1 }).map((_, f) => (
          <line
            key={f}
            x1={LEFT + f * FRET_W}
            x2={LEFT + f * FRET_W}
            y1={TOP}
            y2={TOP + 5 * STR_GAP}
            stroke={f === 0 ? 'var(--color-gray-300)' : 'var(--color-gray-700)'}
            strokeWidth={f === 0 ? 2.5 : 1}
          />
        ))}
        {/* strings, high e at top like tab */}
        {[1, 2, 3, 4, 5, 6].map((s) => (
          <line key={s} x1={LEFT} x2={W - 6} y1={y(s)} y2={y(s)} stroke="var(--color-gray-600)" strokeWidth={0.6 + s * 0.15} />
        ))}
        {notes.map((n) => (
          <circle
            key={`${n.string}-${n.fret}`}
            cx={x(n.fret)}
            cy={y(n.string)}
            r={5.2}
            fill={n.isRoot ? 'var(--color-indigo-400)' : 'var(--color-gray-900)'}
            stroke="var(--color-indigo-400)"
            strokeWidth={1.3}
          >
            <title>
              {n.name} · string {n.string}, fret {n.fret}
            </title>
          </circle>
        ))}
        {[3, 5, 7, 9, 12].map((f) => (
          <text key={f} x={LEFT + (f - 0.5) * FRET_W} y={H - 4} fontSize={8} fill="var(--color-gray-500)" textAnchor="middle">
            {f}
          </text>
        ))}
      </svg>
      <p className="mt-2 text-xs leading-relaxed text-gray-500">
        Filled dots are {root}, the home note. {scale.tip}
      </p>
    </div>
  )
}
