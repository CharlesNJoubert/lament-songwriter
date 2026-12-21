import { forwardRef } from 'react'
import { ChartSection, timeForSection } from '../../lib/chart'
import { getChordDef } from '../../lib/chords'
import ChordDiagram from '../chords/ChordDiagram'

interface Props {
  sections: ChartSection[]
  displayChord: (chord: string) => string
  voicings?: Record<string, string>
  fontSize: number
  currentId: string | null
  sectionTimes?: Record<string, number>
  onSeek?: (seconds: number) => void
}

export function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

function ChordName({ name, voicings }: { name: string; voicings?: Record<string, string> }) {
  const def = getChordDef(name, voicings)
  return (
    <span className="group/chord relative inline-block cursor-default font-sans font-semibold text-indigo-300">
      {name}
      {def && (
        <span className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden rounded-lg border border-gray-700 bg-gray-900 p-2 shadow-xl group-hover/chord:block">
          <ChordDiagram chord={def} size={1.3} />
        </span>
      )}
    </span>
  )
}

/** Chords sit above the syllable they change on, like a printed chord sheet. */
const SongSheet = forwardRef<HTMLDivElement, Props>(function SongSheet(
  { sections, displayChord, voicings, fontSize, currentId, sectionTimes, onSeek },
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
              const chordOnly = line.hasChords && line.segments.every((g) => !g.text.trim())
              if (chordOnly)
                return (
                  <div key={li} className="mb-[0.5em] flex flex-wrap gap-x-[1.4em]">
                    {line.segments.map((g, gi) => g.chord && <ChordName key={gi} name={displayChord(g.chord)} voicings={voicings} />)}
                  </div>
                )
              return (
                <div key={li} className="mb-[0.35em] flex flex-wrap items-end">
                  {line.segments.map((g, gi) => (
                    <span key={gi} className="inline-flex flex-col">
                      {line.hasChords && (
                        <span className="h-[1.3em] pr-[0.6em] text-[0.8em] leading-[1.6em]">
                          {g.chord ? <ChordName name={displayChord(g.chord)} voicings={voicings} /> : '\u00a0'}
                        </span>
                      )}
                      <span className="whitespace-pre-wrap">{g.text || (g.chord ? '\u00a0' : '')}</span>
                    </span>
                  ))}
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
