import { useSongStore } from '../../store/songStore'
import { CHORD_LIBRARY } from '../../data/chordLibrary'
import { getChordDef } from '../../lib/chords'
import { chordsInChart, parseChart } from '../../lib/chart'
import { useMemo } from 'react'
import { ELECTRIC_VOICINGS } from '../../data/theoryData'
import ChordCard from './ChordCard'
import ChordDiagram from './ChordDiagram'

export default function ChordsPanel() {
  const selectedChord = useSongStore((s) => s.selectedChord)
  const setSelectedChord = useSongStore((s) => s.setSelectedChord)
  const progression = useSongStore((s) => s.song.chordProgression)
  const lyrics = useSongStore((s) => s.song.lyrics)
  const voicings = useSongStore((s) => s.song.voicings)
  const chordProgression = useMemo(() => {
    const fromChart = chordsInChart(parseChart(lyrics))
    return fromChart.length ? fromChart : progression
  }, [lyrics, progression])
  const electricSwap = ELECTRIC_VOICINGS.find((v) => v.openChord === selectedChord)

  const selected = getChordDef(selectedChord, voicings)

  return (
    <div className="h-full flex overflow-hidden">
      {/* Chord grid */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Chords & Finger Positions</h1>
          <p className="text-sm text-gray-400 mt-1">
            Click any chord to see the full fingering diagram
          </p>
        </div>

        <div className="mb-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Chords in this song
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
            {chordProgression.map((chordName, i) => {
              const def = getChordDef(chordName, voicings)
              if (!def) return null
              return (
                <ChordCard
                  key={i}
                  chord={def}
                  isSelected={selectedChord === chordName}
                  onClick={() => setSelectedChord(chordName)}
                />
              )
            })}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            All Chords
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.values(CHORD_LIBRARY).map((chord) => (
              <ChordCard
                key={chord.name}
                chord={chord}
                isSelected={selectedChord === chord.name}
                onClick={() => setSelectedChord(chord.name)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="hidden w-72 flex-col items-center overflow-y-auto border-l border-gray-800 bg-gray-950 p-6 md:flex">
          <h2 className="text-xl font-bold text-gray-100 mb-1">{selected.name}</h2>
          <p className="text-sm text-gray-400 mb-6">{selected.displayName}</p>

          <div className="bg-gray-900 rounded-2xl p-6">
            <ChordDiagram chord={selected} size={2} />
          </div>

          <div className="mt-6 w-full">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Fingering
            </h3>
            <div className="space-y-2">
              {selected.fingers
                .filter((f) => f.fret > 0)
                .sort((a, b) => b.string - a.string)
                .map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
                  >
                    <span className="text-xs text-gray-400">
                      String {f.string} · Fret {f.fret}
                    </span>
                    <span className="text-xs font-mono bg-indigo-600 text-white px-2 py-0.5 rounded">
                      Finger {f.finger}
                    </span>
                  </div>
                ))}
              {selected.fingers
                .filter((f) => f.fret === 0)
                .map((f, i) => (
                  <div
                    key={`open-${i}`}
                    className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
                  >
                    <span className="text-xs text-gray-400">String {f.string}</span>
                    <span className="text-xs font-mono bg-green-700 text-white px-2 py-0.5 rounded">
                      Open
                    </span>
                  </div>
                ))}
              {selected.fingers
                .filter((f) => f.fret === -1)
                .map((f, i) => (
                  <div
                    key={`mute-${i}`}
                    className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
                  >
                    <span className="text-xs text-gray-400">String {f.string}</span>
                    <span className="text-xs font-mono bg-red-800 text-white px-2 py-0.5 rounded">
                      Muted
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {selected.barre && (
            <div className="mt-4 w-full bg-indigo-950 border border-indigo-800 rounded-xl p-3">
              <p className="text-xs text-indigo-300">
                <span className="font-semibold">Barre chord</span> — Press finger 1 flat
                across all strings at fret {selected.barre}.
              </p>
            </div>
          )}

          {electricSwap && CHORD_LIBRARY[electricSwap.electricChord] && (
            <div className="mt-4 w-full bg-amber-950/40 border border-amber-700/40 rounded-xl p-3">
              <div className="text-xs text-amber-300 font-semibold mb-1">⚡ Try on Electric</div>
              <div className="text-xs text-gray-400 leading-relaxed mb-3">{electricSwap.why}</div>
              <div className="flex flex-col items-center">
                <div className="bg-gray-900 rounded-lg p-2">
                  <ChordDiagram chord={CHORD_LIBRARY[electricSwap.electricChord]} size={1.6} />
                </div>
                <button
                  onClick={() => setSelectedChord(electricSwap.electricChord)}
                  className="mt-2 text-xs text-amber-300 hover:text-amber-100 underline transition-colors"
                >
                  Show {electricSwap.electricChord} fingering →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
