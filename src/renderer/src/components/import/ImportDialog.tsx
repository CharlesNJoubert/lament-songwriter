import { useEffect, useRef, useState } from 'react'
import { Loader2, X, Youtube } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useSongStore } from '../../store/songStore'
import { songFromAnalysis } from '../../lib/importSong'

type Phase = { kind: 'idle' } | { kind: 'working'; started: number } | { kind: 'error'; message: string }

const STEPS = [
  { after: 0, text: 'Sending the video to Gemini' },
  { after: 8, text: 'Watching the lesson and listening to the chords' },
  { after: 45, text: 'Working out the strumming and the tab' },
  { after: 110, text: 'Writing out the chord sheet' },
  { after: 200, text: 'Still going. Long lessons can take up to five minutes' }
]

export default function ImportDialog() {
  const open = useUIStore((s) => s.importOpen)
  const initialUrl = useUIStore((s) => s.importUrl)
  const close = useUIStore((s) => s.closeImport)
  const addSong = useSongStore((s) => s.addSong)
  const setActivePanel = useSongStore((s) => s.setActivePanel)

  const [url, setUrl] = useState('')
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [now, setNow] = useState(Date.now())
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setUrl(initialUrl)
      if (phase.kind !== 'working') setPhase({ kind: 'idle' })
      setTimeout(() => inputRef.current?.focus(), 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialUrl])

  useEffect(() => {
    if (phase.kind !== 'working') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [phase.kind])

  if (!open) return null

  const working = phase.kind === 'working'
  const elapsed = working ? Math.floor((now - phase.started) / 1000) : 0
  const step = [...STEPS].reverse().find((s) => elapsed >= s.after)!

  const run = async () => {
    if (!url.trim()) return
    if (!window.api?.analyseVideo) {
      setPhase({ kind: 'error', message: 'Video import runs in the desktop app. Start it with npm run dev.' })
      return
    }
    setPhase({ kind: 'working', started: Date.now() })
    setNow(Date.now())
    let res: Awaited<ReturnType<typeof window.api.analyseVideo>>
    try {
      res = await window.api.analyseVideo(url.trim())
    } catch (err) {
      setPhase({ kind: 'error', message: err instanceof Error ? err.message : 'The import stopped unexpectedly. Try again.' })
      return
    }
    if (!res.ok) {
      setPhase({ kind: 'error', message: res.error })
      return
    }
    const fellBack = res.model !== res.requestedModel
    addSong(songFromAnalysis(res.analysis, res.videoId, fellBack ? `${res.model} (${res.requestedModel} was busy)` : res.model))
    setActivePanel('practise')
    setPhase({ kind: 'idle' })
    close()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !working && close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        className="w-full max-w-lg rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
        onKeyDown={(e) => e.key === 'Escape' && !working && close()}
      >
        <div className="mb-1 flex items-start justify-between">
          <h2 id="import-title" className="flex items-center gap-2 text-lg font-semibold text-gray-50">
            <Youtube size={20} className="text-indigo-300" /> Learn a song from a YouTube lesson
          </h2>
          {!working && (
            <button onClick={close} className="rounded-md p-1 text-gray-400 hover:bg-gray-800" aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>
        <p className="mb-5 text-sm leading-relaxed text-gray-400">
          Paste a lesson you like. Gemini watches it and writes out the chords, strumming, lyrics and tab as a new
          song, with the video alongside so you can jump to each part.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void run()
          }}
          className="flex gap-2"
        >
          <input
            ref={inputRef}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              if (phase.kind === 'error') setPhase({ kind: 'idle' })
            }}
            disabled={working}
            placeholder="https://youtu.be/…"
            className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={working || !url.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            Break it down
          </button>
        </form>

        {working && (
          <div className="mt-5 rounded-lg border border-gray-800 bg-gray-950 p-4" aria-live="polite">
            <div className="flex items-center gap-3 text-sm text-gray-200">
              <Loader2 size={16} className="animate-spin text-indigo-300" />
              <span className="flex-1">{step.text}</span>
              <span className="tabular-nums text-gray-500">{formatElapsed(elapsed)}</span>
            </div>
            <p className="mt-2 text-xs text-gray-500">Usually two to three minutes. Keep this window open.</p>
          </div>
        )}

        {phase.kind === 'error' && (
          <p className="mt-4 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200" role="alert">
            {phase.message}
          </p>
        )}

        <p className="mt-5 text-xs leading-relaxed text-gray-500">
          AI transcriptions are a first draft and can differ from run to run. Check them against the video, and fix the
          chord sheet in AI Lyrics. Use the Tempo control in Practise if the speed feels off.
        </p>
      </div>
    </div>
  )
}

function formatElapsed(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
