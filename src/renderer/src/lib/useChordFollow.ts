import { useCallback, useEffect, useRef, useState } from 'react'
import { ChordEvent, eventAt, sectionRange } from './timeline'

interface Options {
  events: ChordEvent[]
  running: boolean
  /** Metronome position in the bar (eighths), -1 when stopped. */
  step: number
  /** Bars started since the metronome began (1 = first bar). */
  bar: number
  stepsPerBar: number
  /** Index of the chord to start from when the metronome starts. */
  startIndex: number
  loop: boolean
  onEnd: () => void
}

export type FollowState =
  | { kind: 'idle' }
  | { kind: 'count-in'; beat: number }
  | { kind: 'playing'; index: number; into: number }
  | { kind: 'ended' }

interface Anchor {
  /** Metronome position (eighths since start) where the chart picks up. */
  at: number
  /** Chart position (eighths from the top) at that moment. */
  offset: number
  /** Event index started from; its section is the loop. */
  from: number
  /** True for the opening count-in, false for a jump waiting on the downbeat. */
  countIn: boolean
}

/**
 * Turns metronome ticks into "which chord is sounding". The first bar is a
 * count-in; after that every eighth note moves one step along the chart, so
 * chord changes land exactly where they are written. A jump while playing
 * waits for the next downbeat, and looping repeats the start chord's section.
 */
export function useChordFollow({ events, running, step, bar, stepsPerBar, startIndex, loop, onEnd }: Options) {
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const startRef = useRef(startIndex)
  startRef.current = startIndex

  useEffect(() => {
    if (!running || !events.length) return setAnchor(null)
    const from = Math.min(Math.max(0, startRef.current), events.length - 1)
    setAnchor({ at: stepsPerBar, offset: events[from].start, from, countIn: true })
    // Only on start/stop: later start changes go through jumpTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  // Eighths since the metronome started.
  const abs = running && step >= 0 && bar > 0 ? (bar - 1) * stepsPerBar + step : -1

  /** Move to another chord on the next downbeat. */
  const jumpTo = useCallback(
    (index: number) => {
      if (!running || abs < 0 || !events[index]) return
      const nextBar = (Math.floor(abs / stepsPerBar) + 1) * stepsPerBar
      setAnchor({ at: nextBar, offset: events[index].start, from: index, countIn: false })
    },
    [running, abs, stepsPerBar, events]
  )

  const last = useRef<FollowState>({ kind: 'idle' })
  let state: FollowState = { kind: 'idle' }

  if (running && anchor) {
    if (abs < anchor.at) {
      // Count-in before the first chord; during a pending jump the chord that
      // is still sounding stays lit.
      state = anchor.countIn ? { kind: 'count-in', beat: Math.max(0, abs) } : last.current
    } else {
      let pos = anchor.offset + (abs - anchor.at)
      if (loop) {
        const [a, b] = sectionRange(events, anchor.from)
        const lo = events[a].start
        const hi = events[b].start + events[b].len
        if (pos >= hi) pos = lo + ((pos - hi) % (hi - lo))
      }
      const index = eventAt(events, pos)
      state = index >= 0 ? { kind: 'playing', index, into: pos - events[index].start } : { kind: 'ended' }
    }
  }
  last.current = state.kind === 'playing' ? state : running ? last.current : { kind: 'idle' }

  const ended = state.kind === 'ended'
  useEffect(() => {
    if (ended) onEnd()
  }, [ended, onEnd])

  return { state, jumpTo }
}
