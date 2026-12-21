import { forwardRef } from 'react'
import { ChartSection, timeForSection } from '../../lib/chart'
import { getChordDef } from '../../lib/chords'
import { chordKey } from '../../lib/timeline'
import ChordDiagram from '../chords/ChordDiagram'

export interface ChordMarks {
  /** Chord sounding now. */
  active?: string
  /** Chord coming next. */
  next?: string
  /** Where practice starts when the metronome is switched on. */
  start?: string
}

interface Props {
  sections: ChartSection[]
  displayChord: (chord: string) => string
  voicings?: Record<string, string>
  fontSize: number
  currentId: string | null
  sectionTimes?: Record<string, number>
  onSeek?: (seconds: number) => void
  marks?: ChordMarks
  /** Clicking a chord: start (or jump) practice there. */
  onChordClick?: (key: string) => void
}

export function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

function ChordName({
  name,
  voicings,
  id,
  marks,
  onClick
}: {
  name: string
  voicings?: Record<string, string>
  id: string
  marks?: ChordMarks
  onClick?: (key: string) => void
}) {
  const def = getChordDef(name, voicings)
  const active = marks?.active === id
  const next = !active && marks?.next === id
  const start = !active && !marks?.active && marks?.start === id
  return (
    <button
      type="button"
      data-chord={id}
      onClick={() => onClick?.(id)}
      aria-current={active ? 'true' : undefined}
      title={onClick ? 'Practise from this chord' : undefined}
      className={`group/chord relative -mx-[0.25em] inline-block rounded-md px-[0.25em] font-sans font-semibold transition-colors duration-75 ${
        active
          ? 'bg-indigo-400 text-gray-950 shadow-[0_0_0_3px_rgba(211,164,67,0.35)]'
          : next
            ? 'text-indigo-200 outline outline-1 outline-indigo-500/60'
            : start
              ? 'text-indigo-200 outline outline-1 outline-dashed outline-indigo-400'
              : 'text-indigo-300 hover:bg-gray-800'
      }`}
    >
      {name}
      {def && (
        <span className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden rounded-lg border border-gray-700 bg-gray-900 p-2 shadow-xl group-hover/chord:block">
          <ChordDiagram chord={def} size={1.3} />
        </span>
      )}
    </button>
  )
}

/** Chords sit above the syllable they change on, like a printed chord sheet. */
const SongSheet = forwardRef<HTMLDivElement, Props>(function SongSheet(
  { sections, displayChord, voicings, fontSize, currentId, sectionTimes, onSeek, marks, onChordClick },
  ref
) {
  return (
    <div ref={ref} className="font-serif text-gray-100" style={{ fontSize, lineHeight: 1.35 }}>
      {sections.map((section) => {
        const time = timeForSection(section.label, sectionTimes)
        return (
          <section key={section.id} data-section={section.id} className="mb-[1.6em] scroll-mt-24">
            {section.label && (
              <div className="mb-[0.5em] flex items-baseline gap-3 font-sans">
                <h3
                  className={`text-[0.72em] font-semibold tracking-wide transition-colors ${
                    currentId === section.id ? 'text-indigo-300' : 'text-gray-400'
                  }`}
                >
                  {section.label}
                </h3>
                {time !== undefined && onSeek && (
                  <button
                    onClick={() => onSeek(time)}
                    className="rounded px-1.5 text-[0.6em] text-gray-500 hover:bg-gray-800 hover:text-gray-200"
                    title="Play this part of the video"
                  >
                    ▶ {formatTime(time)}
                  </button>
                )}
              </div>
            )}
            {section.lines.map((line, li) => {
              const empty = line.segments.every((g) => !g.text.trim() && !g.chord)
              if (empty) return <div key={li} className="h-[0.9em]" />
              const chord = (g: (typeof line.segments)[number], gi: number) =>
                g.chord && (
                  <ChordName
                    id={chordKey(section.id, li, gi)}
                    name={displayChord(g.chord)}
                    voicings={voicings}
                    marks={marks}
                    onClick={onChordClick}
                  />
                )
              const chordOnly = line.hasChords && line.segments.every((g) => !g.text.trim())
              if (chordOnly)
                return (
                  <div key={li} className="mb-[0.5em] flex flex-wrap gap-x-[1.4em]">
                    {line.segments.map((g, gi) => g.chord && <span key={gi}>{chord(g, gi)}</span>)}
                  </div>
                )
              return (
                <div key={li} className="mb-[0.35em] flex flex-wrap items-end">
                  {line.segments.map((g, gi) => {
                    const sounding = !!g.chord && marks?.active === chordKey(section.id, li, gi)
                    return (
                      <span key={gi} className="inline-flex flex-col">
                        {line.hasChords && (
                          <span className="h-[1.3em] pr-[0.6em] text-[0.8em] leading-[1.6em]">{chord(g, gi) || '\u00a0'}</span>
                        )}
                        <span
                          className={`whitespace-pre-wrap transition-colors duration-75 ${
                            sounding ? 'text-gray-50 underline decoration-indigo-400 decoration-2 underline-offset-[0.25em]' : ''
                          }`}
                        >
                          {g.text || (g.chord ? '\u00a0' : '')}
                        </span>
                      </span>
                    )
                  })}
                </div>
              )
            })}
          </section>
        )
      })}
    </div>
  )
})

export default SongSheet
