import { useSongStore } from './store/songStore'
import Sidebar from './components/layout/Sidebar'
import PanelContainer from './components/layout/PanelContainer'
import SongPicker from './components/songs/SongPicker'
import ImportDialog from './components/import/ImportDialog'
import { useUIStore } from './store/uiStore'
import { Youtube } from 'lucide-react'

// macOS draws the window buttons on the left of the title bar; Windows/Linux on the right.
const IS_MAC = navigator.userAgent.includes('Macintosh')

export default function App() {
  const title = useSongStore((s) => s.song.title)
  const setTitle = useSongStore((s) => s.setTitle)
  const openImport = useUIStore((s) => s.openImport)

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100 overflow-hidden">
      {/* Title bar drag region */}
      <div
        className={`flex items-center h-9 bg-gray-950 border-b border-gray-800 shrink-0 select-none gap-3 ${
          IS_MAC ? 'pl-20 pr-3' : 'pl-4 pr-36'
        }`}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <span className="font-serif text-sm font-semibold text-gray-300 shrink-0">
          Geetar Practise
        </span>
        <SongPicker />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="bg-transparent text-sm text-gray-300 border-none outline-none flex-1 min-w-0"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          placeholder="Song title..."
        />
        <button
          onClick={() => openImport()}
          className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-gray-800"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          title="Learn a song from a YouTube lesson"
        >
          <Youtube size={14} /> Import from YouTube
        </button>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <PanelContainer />
      </div>
      <ImportDialog />
    </div>
  )
}
