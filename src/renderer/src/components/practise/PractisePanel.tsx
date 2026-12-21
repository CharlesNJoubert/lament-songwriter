import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import YouTube, { YouTubeEvent } from 'react-youtube'
import { ExternalLink, Minus, Pause, Play, Plus, Timer, Youtube as YoutubeIcon, PenLine } from 'lucide-react'
import { useSongStore } from '../../store/songStore'
import { usePracticeStore, useSongPractice } from '../../store/practiceStore'
import { useUIStore } from '../../store/uiStore'
import { chordsInChart, parseChart, timeForSection } from '../../lib/chart'
import { getChordDef, powerChord, simplifyChord, transposeChord, transposeKey } from '../../lib/chords'
import { ChordStyle } from '../../store/practiceStore'
import ScaleCard from './ScaleCard'
import PickingCard from './PickingCard'
import { tuningOffsets } from '../../lib/importSong'
import { meterFor, patternForSection } from '../../lib/rhythm'
import { useMetronome } from '../../lib/useMetronome'
import ChordDiagram from '../chords/ChordDiagram'
import SongSheet, { formatTime } from './SongSheet'
import StrumStrip from './StrumStrip'

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  format = (v: number) => String(v)
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  format?: (v: number) => string
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <span className="mr-1 text-xs text-gray-400">{label}</span>
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="rounded-md p-1 text-gray-300 hover:bg-gray-800 disabled:opacity-30"
        aria-label={`Lower ${label.toLowerCase()}`}
      >
        <Minus size={14} />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums text-gray-100">{format(value)}</span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="rounded-md p-1 text-gray-300 hover:bg-gray-800 disabled:opacity-30"
        aria-label={`Raise ${label.toLowerCase()}`}
      >
        <Plus size={14} />
      </button>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="text-sm font-medium text-gray-200">{value}</dd>
    </div>
  )
}

const signed = (v: number) => (v > 0 ? `+${v}` : String(v))

export default function PractisePanel() {
  const song = useSongStore((s) => s.song)
  const setActivePanel = useSongStore((s) => s.setActivePanel)
  const practice = useSongPractice(song.id)
  const update = usePracticeStore((s) => s.update)
  const prefs = usePracticeStore()
  const openImport = useUIStore((s) => s.openImport)

  const sections = useMemo(() => parseChart(song.lyrics, song.title), [song.lyrics, song.title])
  const hasChords = sections.some((s) => s.lines.some((l) => l.hasChords))

  const songCapo = song.capo ?? 0
  const capo = practice.capo ?? songCapo
  const shapeShift = practice.transpose + (songCapo - capo)
  const chordStyle: ChordStyle = practice.chordStyle ?? (practice.simplify ? 'easier' : 'written')
  const displayChord = useCallback(
    (c: string) => {
      const t = transposeChord(c, shapeShift)
      return chordStyle === 'easier' ? simplifyChord(t) : chordStyle === 'power' ? powerChord(t) : t
    },
    [shapeShift, chordStyle]
  )
  // The video's exact shapes only apply when chords are shown as written and not moved.
  const voicings = chordStyle === 'written' && shapeShift === 0 ? song.voicings : undefined
  const chords = useMemo(
    () => [...new Set(chordsInChart(sections).map(displayChord))],
    [sections, displayChord]
  )

  // ── Metronome ──
  const meter = meterFor(song.timeSignature)
  const bpm = Math.round((song.tempo * practice.tempoPct) / 100)
  const metro = useMetronome(bpm, song.timeSignature, prefs.subdivide)

  // ── Current section (for the strum pattern and highlight) ──
  const scrollRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [currentId, setCurrentId] = useState<string | null>(sections[0]?.id ?? null)
  useEffect(() => {
    const root = scrollRef.current
    const sheet = sheetRef.current
    if (!root || !sheet) return
    const els = [...sheet.querySelectorAll<HTMLElement>('[data-section]')]
    const onScroll = () => {
      const top = root.getBoundingClientRect().top + 140
      let id = els[0]?.dataset.section ?? null
      for (const el of els) if (el.getBoundingClientRect().top <= top) id = el.dataset.section ?? id
      setCurrentId(id)
    }
    onScroll()
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [sections])

  const currentLabel = sections.find((s) => s.id === currentId)?.label ?? ''
  const autoPattern = patternForSection(song.strummingPatterns, currentLabel)
  const pattern =
    song.strummingPatterns.find((p) => p.name === practice.pattern) ?? autoPattern ?? song.strummingPatterns[0]

  // ── Autoscroll ──
  const [scrolling, setScrolling] = useState(false)
  useEffect(() => {
    if (!scrolling) return
    const el = scrollRef.current
    if (!el) return
    let last = performance.now()
    let carry = 0
    let raf = 0
    const tick = (now: number) => {
      const px = ((now - last) / 1000) * (6 + prefs.scrollSpeed * 7) + carry
      last = now
      carry = px % 1
      el.scrollTop += Math.floor(px)
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setScrolling(false)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [scrolling, prefs.scrollSpeed])

  // ── Keyboard: Space scrolls, M metronome ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      // Leave keys to anything that handles them itself: fields, buttons, links,
      // radio/tab controls, and the import dialog.
      if (e.defaultPrevented) return
      if (t.closest('input, textarea, select, [contenteditable], button, a, [role="radio"], [role="tab"], [role="dialog"]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        setScrolling((v) => !v)
      } else if (e.key.toLowerCase() === 'm') metro.toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [metro])

  // ── Video ──
  const videoId = song.videoIds[0]
  const playerRef = useRef<YouTubeEvent['target'] | null>(null)
  const seek = (seconds: number) => {
    playerRef.current?.seekTo(seconds, true)
    playerRef.current?.playVideo()
  }

  const jumpTo = (id: string) => {
    const el = sheetRef.current?.querySelector<HTMLElement>(`[data-section="${id}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const set = (patch: Parameters<typeof update>[1]) => update(song.id, patch)
  // In a lowered tuning the shapes say Em but it sounds a step lower (Dm).
  const tuneShift = tuningOffsets(song.tuning)[5] + capo
  const shapeKeyLabel = transposeKey(song.key, shapeShift)
  const soundingKey = transposeKey(shapeKeyLabel, tuneShift)
  const keyLabel = soundingKey === shapeKeyLabel ? soundingKey : `${shapeKeyLabel} shapes, sounds ${soundingKey}`

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-gray-800 bg-gray-950/80 px-6 py-2.5">
          <button
            onClick={() => setScrolling((v) => !v)}
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              scrolling ? 'bg-indigo-400 text-gray-950' : 'bg-indigo-600 text-white hover:bg-indigo-500'
            }`}
            title="Autoscroll (Space)"
          >
            {scrolling ? <Pause size={15} /> : <Play size={15} />}
            {scrolling ? 'Pause' : 'Autoscroll'}
          </button>
          <Stepper label="Speed" value={prefs.scrollSpeed} min={1} max={10} onChange={(v) => prefs.set({ scrollSpeed: v })} />

          <div className="h-6 w-px bg-gray-800" />

          <button
            onClick={metro.toggle}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              metro.running
                ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100'
                : 'border-gray-700 text-gray-200 hover:border-gray-500'
            }`}
            title="Metronome (M)"
          >
            <Timer size={15} />
            <span className="tabular-nums">{bpm} bpm</span>
          </button>
          <Stepper
            label="Tempo"
            value={practice.tempoPct / 5}
            min={8}
            max={30}
            format={(v) => `${v * 5}%`}
            onChange={(v) => set({ tempoPct: v * 5 })}
          />

          <div className="h-6 w-px bg-gray-800" />

          <Stepper label="Transpose" value={practice.transpose} min={-11} max={11} format={signed} onChange={(v) => set({ transpose: v })} />
          <Stepper label="Capo" value={capo} min={0} max={9} format={(v) => (v ? String(v) : 'None')} onChange={(v) => set({ capo: v })} />
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Chord style">
            <span className="text-xs text-gray-400">Chords</span>
            <div className="flex rounded-full border border-gray-700 p-0.5">
              {(
                [
                  ['written', 'As written'],
                  ['easier', 'Easier'],
                  ['power', 'Power']
                ] as [ChordStyle, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={chordStyle === id}
                  onClick={() => set({ chordStyle: id, simplify: false })}
                  className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                    chordStyle === id ? 'bg-gray-700 text-gray-50' : 'text-gray-400 hover:text-gray-200'
                  }`}
                  title={
                    id === 'easier'
                      ? 'Swap hard chords for simpler ones with the same feel'
                      : id === 'power'
                        ? 'Root and fifth only: great for electric and rock'
                        : 'Chords as the song is written'
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Stepper label="Text" value={prefs.fontSize} min={14} max={30} onChange={(v) => prefs.set({ fontSize: v })} />
        </div>

        {/* Sheet */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-6 pt-8 pb-[50vh] xl:px-8">
            <header className="mb-8">
              <h1 className="font-serif text-4xl font-semibold leading-tight text-gray-50">{song.title || 'Untitled song'}</h1>
              {song.artist && <p className="mt-1 text-lg text-gray-400">{song.artist}</p>}
              {song.transcribedBy && (
                <button
                  onClick={() =>
                    window.api?.openExternal(
                      `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(
                        `${song.title} ${song.artist ?? ''}`.trim()
                      )}`
                    )
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gray-700 px-3 py-1 text-xs text-gray-300 hover:border-gray-500 hover:text-gray-100"
                  title="Open Ultimate Guitar's versions in your browser to cross-check the chords"
                >
                  <ExternalLink size={12} /> Compare on Ultimate Guitar
                </button>
              )}
              <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                <Fact label="Key" value={keyLabel} />
                <Fact label="Tempo" value={`${song.tempo} bpm`} />
                <Fact label="Time" value={song.timeSignature.join('/')} />
                <Fact label="Capo" value={capo ? `Fret ${capo}` : 'None'} />
                <Fact label="Tuning" value={song.tuning ?? 'Standard'} />
                {song.difficulty && <Fact label="Level" value={song.difficulty} />}
              </dl>
              {song.transcribedBy && (
                <p className="mt-4 text-xs text-gray-500">
                  Transcribed from the video by {song.transcribedBy}. A first draft: check it against the lesson.
                </p>
              )}
              {song.notes && (
                <p className="mt-5 max-w-prose rounded-lg border border-gray-800 bg-gray-900 px-4 py-3 text-sm leading-relaxed text-gray-300">
                  {song.notes}
                </p>
              )}
            </header>

            {hasChords ? (
              <SongSheet
                ref={sheetRef}
                sections={sections}
                displayChord={displayChord}
                voicings={voicings}
                fontSize={prefs.fontSize}
                currentId={currentId}
                sectionTimes={videoId ? song.sectionTimes : undefined}
                onSeek={videoId ? seek : undefined}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-gray-700 p-8">
                <h2 className="text-lg font-semibold text-gray-100">This song has no chords yet</h2>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-gray-400">
                  Paste a YouTube lesson and the app will write out the chords, strumming, lyrics and tab for you.
                  Or add chords to your lyrics by hand, in square brackets before the word they change on, like
                  <code className="mx-1 rounded bg-gray-800 px-1 text-indigo-300">[Em]How long</code>.
                </p>
                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => openImport()}
                    className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <YoutubeIcon size={16} /> Import from YouTube
                  </button>
                  <button
                    onClick={() => setActivePanel('lyrics')}
                    className="flex items-center gap-2 rounded-full border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:border-gray-500"
                  >
                    <PenLine size={16} /> Write chords in lyrics
                  </button>
                </div>
                {sections.length > 0 && (
                  <div ref={sheetRef} className="mt-8 opacity-60">
                    <SongSheet sections={sections} displayChord={displayChord} fontSize={prefs.fontSize} currentId={null} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rail */}
      <aside className="w-72 shrink-0 overflow-y-auto border-l border-gray-800 bg-gray-950 xl:w-80">
        {videoId && (
          <div className="border-b border-gray-800 p-4">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
              <YouTube
                videoId={videoId}
                opts={{ width: '100%', height: '100%', playerVars: { rel: 0, modestbranding: 1 } }}
                onReady={(e: YouTubeEvent) => (playerRef.current = e.target)}
                className="absolute inset-0"
                iframeClassName="h-full w-full"
              />
            </div>
          </div>
        )}

        <div className="border-b border-gray-800 p-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-200">Chords in this song</h2>
          {chords.length === 0 ? (
            <p className="text-sm text-gray-500">None yet.</p>
          ) : (
            <div className="grid grid-cols-3 gap-x-2 gap-y-3">
              {chords.map((c) => {
                const def = getChordDef(c, voicings)
                return (
                  <div key={c} className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-indigo-300">{c}</span>
                    {def ? (
                      <ChordDiagram chord={def} size={0.85} />
                    ) : (
                      <span className="mt-2 text-xs text-gray-600">No diagram</span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {pattern && (
          <div className="border-b border-gray-800 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-200">Strum</h2>
              {song.strummingPatterns.length > 1 && (
                <select
                  value={practice.pattern ?? ''}
                  onChange={(e) => set({ pattern: e.target.value || undefined })}
                  className="max-w-44 truncate rounded-md border border-gray-700 bg-gray-900 px-2 py-1 text-xs text-gray-200"
                >
                  <option value="">Follow section{autoPattern ? ` (${autoPattern.name})` : ''}</option>
                  {song.strummingPatterns.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {song.strummingPatterns.length <= 1 && <p className="mb-2 text-xs text-gray-400">{pattern.name}</p>}
            <StrumStrip
              pattern={pattern}
              step={metro.step < 0 ? -1 : Math.max(0, metro.bar - 1) * meter.stepsPerBar + metro.step}
              eighthsPerBeat={meter.eighthsPerBeat}
            />
            <p className="mt-3 text-xs leading-relaxed text-gray-500">
              {metro.running
                ? 'Strum along with the lit arrow.'
                : 'Start the metronome to see each strum light up in time.'}{' '}
              Slow the tempo until it feels easy, then raise it.
            </p>
          </div>
        )}

        {song.measures.some((m) => m.tabNotes.length > 0) && (
          <div className="border-b border-gray-800 p-4">
            <PickingCard
              measures={song.measures}
              sectionLabel={currentLabel}
              step={metro.step}
              bar={metro.bar}
              running={metro.running}
              shifted={shapeShift !== 0}
            />
          </div>
        )}

        <div className="border-b border-gray-800 p-4">
          <ScaleCard
            shapeKey={shapeKeyLabel}
            scaleId={practice.scale}
            onChange={(id) => set({ scale: id })}
          />
        </div>

        {sections.some((s) => s.label) && (
          <div className="p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-200">Song map</h2>
            <ol className="space-y-0.5">
              {sections
                .filter((s) => s.label)
                .map((s) => {
                  const t = videoId ? timeForSection(s.label, song.sectionTimes) : undefined
                  return (
                    <li key={s.id} className="flex items-center gap-1">
                      <button
                        onClick={() => jumpTo(s.id)}
                        className={`flex-1 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                          currentId === s.id ? 'bg-gray-800 text-indigo-200' : 'text-gray-300 hover:bg-gray-900'
                        }`}
                      >
                        {s.label}
                      </button>
                      {t !== undefined && (
                        <button
                          onClick={() => {
                            jumpTo(s.id)
                            seek(t)
                          }}
                          className="rounded-md px-2 py-1.5 text-xs tabular-nums text-gray-500 hover:bg-gray-900 hover:text-gray-200"
                          title="Play this part of the video"
                        >
                          {formatTime(t)}
                        </button>
                      )}
                    </li>
                  )
                })}
            </ol>
          </div>
        )}
      </aside>
    </div>
  )
}
