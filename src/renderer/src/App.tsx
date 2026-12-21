import { useSongStore } from './store/songStore'
import Sidebar from './components/layout/Sidebar'
import PanelContainer from './components/layout/PanelContainer'
import SongPicker from './components/songs/SongPicker'
import ImportDialog from './components/import/ImportDialog'
import { useUIStore } from './store/uiStore'
import { Youtube } from 'lucide-react'
import { useEffect } from 'react'
import { parseSongJson } from './lib/songFile'

// macOS draws the window buttons on the left of the title bar; Windows/Linux on the right.
const IS_ELECTRON = navigator.userAgent.includes('Electron')
const IS_MAC = IS_ELECTRON && navigator.userAgent.includes('Macintosh')

export default function App() {
  const title = useSongStore((s) => s.song.title)
  const setTitle = useSongStore((s) => s.setTitle)
  const openImport = useUIStore((s) => s.openImport)
  const addSong = useSongStore((s) => s.addSong)

  // A song handed in at launch (desktop: --import-song <file>).
  useEffect(() => {
    void window.api?.takePendingSong?.().then((json) => {
      if (!json) return
      try {
        addSong(parseSongJson(json))
      } catch (err) {
        console.error(err)
      }
    })
  }, [addSong])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-900 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-gray-100">
      {/* Title bar drag region */}
      <div
        className={`flex items-center h-9 bg-gray-950 border-b border-gray-800 shrink-0 select-none gap-3 ${
          IS_MAC ? 'pl-20 pr-3' : IS_ELECTRON ? 'pl-4 pr-36' : 'h-11 px-3'
        }`}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <span className="hidden shrink-0 font-serif text-sm font-semibold text-gray-300 sm:inline">
          Geetar Practise
        </span>
        <SongPicker />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="hidden min-w-0 flex-1 border-none bg-transparent text-sm text-gray-300 outline-none sm:block"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          placeholder="Song title..."
        />
        <button
          onClick={() => openImport()}
          className="ml-auto flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-gray-800 sm:ml-0"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          title="Learn a song from a YouTube lesson"
        >
          <Youtube size={14} /> <span className="hidden sm:inline">Import from YouTube</span><span className="sm:hidden">Import</span>
        </button>
      </div>

      {/* Main content */}
      {/* Phones: tab bar at the bottom; wider screens: menu on the left */}
      <div className="flex flex-1 flex-col-reverse overflow-hidden md:flex-row">
        <Sidebar />
        <PanelContainer />
      </div>
      <ImportDialog />
    </div>
  )
}
