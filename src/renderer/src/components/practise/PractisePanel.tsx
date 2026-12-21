import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import YouTube, { YouTubeEvent } from 'react-youtube'
import { ExternalLink, Minus, Pause, Play, Plus, Repeat, Timer, Youtube as YoutubeIcon, PenLine, PanelRight, X } from 'lucide-react'
import { buildTimeline, sectionRange } from '../../lib/timeline'
import { FollowState, useChordFollow } from '../../lib/useChordFollow'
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

function BeatDots({ total, filled }: { total: number; filled: number }) {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-full transition-colors duration-75 ${i < filled ? 'bg-indigo-400' : 'bg-gray-700'}`}
        />
      ))}
    </span>
  )
}

/** Live "now / next" chord with the beats it has left, or the count-in. */
function Readout({
  state,
  chordAt,
  nextChord,
  lenOf,
  eighthsPerBeat,
  beatsPerBar,
  startLabel
}: {
  state: FollowState
  chordAt: (i: number) => string
  nextChord?: string
  lenOf: (i: number) => number
  eighthsPerBeat: number
  beatsPerBar: number
  startLabel: string
}) {
  if (state.kind === 'idle')
    return <span className="text-xs text-gray-500">Starts at {startLabel}. Click a chord to start there.</span>
  if (state.kind === 'ended') return <span className="text-sm text-gray-300">End of song</span>
  if (state.kind === 'count-in')
    return (
      <span className="flex items-center gap-2 text-sm text-gray-200" aria-live="polite">
        Count-in <BeatDots total={beatsPerBar} filled={Math.floor(state.beat / eighthsPerBeat) + 1} />
      </span>
    )
  const beats = Math.max(1, Math.round(lenOf(state.index) / eighthsPerBeat))
  return (
    <span className="flex items-center gap-3">
      <span className="min-w-12 rounded-md bg-indigo-400 px-2 py-0.5 text-center text-lg font-bold text-gray-950">
        {chordAt(state.index)}
      </span>
      <BeatDots total={Math.min(beats, 12)} filled={Math.min(12, Math.floor(state.into / eighthsPerBeat) + 1)} />
      {nextChord && <span className="text-sm text-gray-400">then <span className="font-semibold text-indigo-200">{nextChord}</span></span>}
    </span>
  )
}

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

  // ── Autoscroll ── (declared before the chord follow, which turns it off)
  const [scrolling, setScrolling] = useState(false)

  // ── Chord follow: the chart moves with the metronome ──
  const events = useMemo(
    () => buildTimeline(sections, meter.stepsPerBar, meter.eighthsPerBeat),
    [sections, meter.stepsPerBar, meter.eighthsPerBeat]
  )
  const [startKey, setStartKey] = useState<string | null>(null)
  const [loop, setLoop] = useState(false)
  // Phones: the side panel opens as a full-screen sheet.
  const [railOpen, setRailOpen] = useState(false)
  useEffect(() => setStartKey(null), [song.id])
  const clickedIndex = startKey ? events.findIndex((e) => e.key === startKey) : -1
  const sectionStart = events.findIndex((e) => e.sectionId === currentId)
  const startIndex = clickedIndex >= 0 ? clickedIndex : Math.max(0, sectionStart)
  const follow = useChordFollow({
    events,
    running: metro.running,
    step: metro.step,
    bar: metro.bar,
    stepsPerBar: meter.stepsPerBar,
    startIndex,
    loop,
    onEnd: metro.stop
  })
  const playingIndex = follow.state.kind === 'playing' ? follow.state.index : -1
  const activeEvent = events[playingIndex]
  let nextIndex = playingIndex >= 0 ? playingIndex + 1 : -1
  if (loop && playingIndex >= 0) {
    const [a, b] = sectionRange(events, playingIndex)
    if (playingIndex === b) nextIndex = a
  }
  const nextEvent = events[nextIndex]
  const onChordClick = (key: string) => {
    setStartKey(key)
    const i = events.findIndex((e) => e.key === key)
    if (metro.running && i >= 0) follow.jumpTo(i)
  }

  // Keep the sounding chord in view (or the start chord during the count-in).
  const followKey = activeEvent?.key ?? (follow.state.kind === 'count-in' ? events[startIndex]?.key : undefined)
  useEffect(() => {
    const root = scrollRef.current
    if (!followKey || !root) return
    const el = sheetRef.current?.querySelector<HTMLElement>(`[data-chord="${followKey}"]`)
    if (!el) return
    const box = root.getBoundingClientRect()
    const top = el.getBoundingClientRect().top - box.top
    if (top < box.height * 0.18 || top > box.height * 0.55)
      root.scrollTo({ top: root.scrollTop + top - box.height * 0.3, behavior: 'smooth' })
  }, [followKey])

  // Starting the metronome hands scrolling over to the chord follow.
  useEffect(() => {
    if (metro.running) setScrolling(false)
  }, [metro.running])

  const sectionLabelOf = (id?: string) => sections.find((s) => s.id === id)?.label ?? ''
  // While playing, the section being played decides the strum and picking.
  const currentLabel = activeEvent ? sectionLabelOf(activeEvent.sectionId) : sectionLabelOf(currentId ?? undefined)
  const autoPattern = patternForSection(song.strummingPatterns, currentLabel)
  const pattern =
    song.strummingPatterns.find((p) => p.name === practice.pattern) ?? autoPattern ?? song.strummingPatterns[0]

  // ── Autoscroll ──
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
        <div className="flex shrink-0 flex-nowrap items-center gap-x-5 gap-y-2 scrollbar-none overflow-x-auto border-b border-gray-800 bg-gray-950/80 px-4 py-2.5 md:flex-wrap md:px-6 [&>*]:shrink-0">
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
          <button
            onClick={() => setLoop((v) => !v)}
            aria-pressed={loop}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
              loop ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100' : 'border-gray-700 text-gray-300 hover:border-gray-500'
            }`}
            title="Repeat the section you start in"
          >
            <Repeat size={14} /> Loop section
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

        {hasChords && (
          <div className="flex min-h-11 shrink-0 items-center gap-3 border-b border-gray-800 bg-gray-950 px-4 py-1.5 md:gap-4 md:px-6">
            <Readout
              state={follow.state}
              chordAt={(i) => displayChord(events[i].chord)}
              nextChord={nextEvent ? displayChord(nextEvent.chord) : undefined}
              lenOf={(i) => events[i].len}
              eighthsPerBeat={meter.eighthsPerBeat}
              beatsPerBar={meter.stepsPerBar / meter.eighthsPerBeat}
              startLabel={sectionLabelOf(events[startIndex]?.sectionId) || 'the top'}
            />
            <button
              onClick={() => setRailOpen(true)}
              className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full border border-gray-700 px-3 py-1 text-xs text-gray-200 md:hidden"
            >
              <PanelRight size={12} /> Tools
            </button>
            {!metro.running && (
              <button
                onClick={metro.toggle}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500 md:ml-auto"
              >
                <Play size={12} /> Play along
              </button>
            )}
            {metro.running && (
              <button
                onClick={metro.stop}
                className="flex items-center gap-1.5 rounded-full border border-gray-700 px-3 py-1 text-xs text-gray-200 hover:border-gray-500 md:ml-auto"
              >
                <Pause size={12} /> Stop
              </button>
            )}
          </div>
        )}

        {/* Sheet */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-4 pt-6 pb-[50vh] md:px-6 md:pt-8 xl:px-8">
            <header className="mb-8">
              <h1 className="font-serif text-3xl font-semibold leading-tight text-gray-50 md:text-4xl">{song.title || 'Untitled song'}</h1>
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
                marks={{ active: activeEvent?.key, next: nextEvent?.key, start: events[startIndex]?.key }}
                onChordClick={onChordClick}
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
      <aside
        className={`${railOpen ? 'fixed inset-0 z-40 block pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]' : 'hidden'} w-full shrink-0 overflow-y-auto border-l border-gray-800 bg-gray-950 md:static md:block md:w-72 md:pt-0 md:pb-0 xl:w-80`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-800 bg-gray-950 px-4 py-2 md:hidden">
          <span className="text-sm font-semibold text-gray-200">Chords, strum and scale</span>
          <button onClick={() => setRailOpen(false)} className="rounded-md p-2 text-gray-300 hover:bg-gray-800" aria-label="Close">
            <X size={18} />
          </button>
        </div>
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
              chord={activeEvent?.chord}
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
