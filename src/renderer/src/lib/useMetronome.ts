import { useCallback, useEffect, useRef, useState } from 'react'
import { meterFor } from './rhythm'

/**
 * Web Audio metronome. Ticks on eighth notes so strum patterns can follow
 * along; clicks every beat (higher on beat 1), with an optional soft click on
 * the in-between eighths.
 */
export function useMetronome(bpm: number, timeSignature: [number, number], subdivide: boolean) {
  const [running, setRunning] = useState(false)
  // Eighth-note position in the bar, -1 when stopped.
  const [step, setStep] = useState(-1)
  // Bars started since the metronome was switched on (1 = first bar).
  const [bar, setBar] = useState(0)

  const ctxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const nextTimeRef = useRef(0)
  const nextStepRef = useRef(0)
  const queueRef = useRef<{ time: number; step: number }[]>([])
  const settings = useRef({ bpm, meter: meterFor(timeSignature), subdivide })
  settings.current = { bpm, meter: meterFor(timeSignature), subdivide }

  const click = (ctx: AudioContext, time: number, kind: 'bar' | 'beat' | 'sub') => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = kind === 'bar' ? 1760 : kind === 'beat' ? 1175 : 880
    const peak = kind === 'sub' ? 0.08 : kind === 'bar' ? 0.5 : 0.3
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
    osc.connect(gain).connect(ctx.destination)
    osc.start(time)
    osc.stop(time + 0.06)
  }

  const stop = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    timerRef.current = null
    rafRef.current = null
    queueRef.current = []
    setRunning(false)
    setStep(-1)
    setBar(0)
  }, [])

  const start = useCallback(() => {
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    void ctx.resume()
    nextTimeRef.current = ctx.currentTime + 0.08
    nextStepRef.current = 0
    queueRef.current = []

    const schedule = () => {
      const { bpm: b, meter, subdivide: sub } = settings.current
      while (nextTimeRef.current < ctx.currentTime + 0.12) {
        const s = nextStepRef.current % meter.stepsPerBar
        if (s === 0) click(ctx, nextTimeRef.current, 'bar')
        else if (meter.isBeat(s)) click(ctx, nextTimeRef.current, 'beat')
        else if (sub) click(ctx, nextTimeRef.current, 'sub')
        queueRef.current.push({ time: nextTimeRef.current, step: s })
        nextTimeRef.current += meter.stepSeconds(b)
        nextStepRef.current = (s + 1) % meter.stepsPerBar
      }
    }

    const draw = () => {
      const q = queueRef.current
      let current: number | null = null
      while (q.length && q[0].time <= ctx.currentTime) current = q.shift()!.step
      if (current !== null) {
        setStep(current)
        if (current === 0) setBar((b) => b + 1)
      }
      rafRef.current = requestAnimationFrame(draw)
    }

    schedule()
    timerRef.current = window.setInterval(schedule, 25)
    rafRef.current = requestAnimationFrame(draw)
    setRunning(true)
  }, [])

  const toggle = useCallback(() => (running ? stop() : start()), [running, start, stop])

  useEffect(() => stop, [stop])

  return { running, step, bar, toggle, stop }
}
