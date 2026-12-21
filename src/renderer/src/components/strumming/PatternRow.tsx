import { StrummingPattern } from '../../types/song'
import StrumStrip from '../practise/StrumStrip'

interface Props {
  pattern: StrummingPattern
  eighthsPerBeat: number
}

export default function PatternRow({ pattern, eighthsPerBeat }: Props) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
      <h3 className="mb-3 text-sm font-semibold text-gray-200">{pattern.name}</h3>
      <div className="max-w-xl">
        <StrumStrip pattern={pattern} step={-1} eighthsPerBeat={eighthsPerBeat} large />
      </div>
    </div>
  )
}
