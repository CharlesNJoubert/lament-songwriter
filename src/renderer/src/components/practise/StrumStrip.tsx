import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { StrummingPattern } from '../../types/song'
import { activeBeat, beatStarts, countLabel } from '../../lib/rhythm'

interface Props {
  pattern: StrummingPattern
  step: number
  /** Eighth notes per counted beat (see meterFor). */
  eighthsPerBeat: number
  large?: boolean
}

/** One bar of strums with the count underneath; the sounding strum lights up. */
export default function StrumStrip({ pattern, step, eighthsPerBeat, large }: Props) {
  const starts = beatStarts(pattern)
  const active = activeBeat(pattern, step)
  const size = large ? 20 : 16
  return (
    <div className="flex flex-wrap gap-1">
      {pattern.beats.map((b, i) => {
        const on = i === active
        const accent = b.accent === 'accent'
        return (
          <div
            key={i}
            className={`flex flex-col items-center rounded-md border px-1 pt-1.5 pb-1 transition-colors duration-75 ${
              large ? 'min-w-9' : 'min-w-7'
            } ${
              on
                ? 'border-indigo-400 bg-indigo-500/25'
                : accent
                  ? 'border-gray-600 bg-gray-800'
                  : 'border-gray-800 bg-gray-900'
            }`}
            style={{ flexGrow: b.subdivision === '4' ? 2 : 1 }}
          >
            <span
              className={
                b.direction === 'down'
                  ? 'text-indigo-300'
                  : b.direction === 'up'
                    ? 'text-purple-300'
                    : b.direction === 'muted'
                      ? 'text-red-300'
                      : 'text-gray-700'
              }
            >
              {b.direction === 'down' && <ArrowDown size={size} strokeWidth={accent ? 3 : 2} />}
              {b.direction === 'up' && <ArrowUp size={size} strokeWidth={accent ? 3 : 2} />}
              {b.direction === 'muted' && <X size={size - 2} />}
              {b.direction === 'rest' && <span className="block text-center" style={{ height: size, width: size }}>·</span>}
            </span>
            <span className={`mt-0.5 text-[11px] tabular-nums ${on ? 'text-indigo-200' : 'text-gray-500'}`}>
              {countLabel(starts[i], eighthsPerBeat)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
