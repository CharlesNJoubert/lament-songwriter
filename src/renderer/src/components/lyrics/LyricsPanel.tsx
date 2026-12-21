import LyricsEditor from './LyricsEditor'
import AIAssistant from './AIAssistant'

export default function LyricsPanel() {
  return (
    <div className="flex h-full flex-col overflow-hidden md:flex-row">
      {/* Lyrics editor — left */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-b border-gray-800 md:border-r md:border-b-0">
        <LyricsEditor />
      </div>

      {/* AI assistant — right */}
      <div className="flex max-h-[45%] w-full flex-col overflow-hidden bg-gray-950 md:max-h-none md:w-80">
        <AIAssistant />
      </div>
    </div>
  )
}
