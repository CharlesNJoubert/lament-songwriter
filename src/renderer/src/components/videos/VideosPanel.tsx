import { useState } from 'react'
import { Trash2, Play, Wand2 } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useSongStore } from '../../store/songStore'
import VideoPlayer from './VideoPlayer'
import VideoSearch from './VideoSearch'

export default function VideosPanel() {
  const videoIds = useSongStore((s) => s.song.videoIds)
  const addVideoId = useSongStore((s) => s.addVideoId)
  const removeVideoId = useSongStore((s) => s.removeVideoId)
  const [activeId, setActiveId] = useState<string | null>(videoIds[0] ?? null)
  const openImport = useUIStore((s) => s.openImport)

  const handleAdd = (id: string) => {
    addVideoId(id)
    setActiveId(id)
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto md:flex-row md:overflow-hidden">
      {/* Sidebar: search + playlist */}
      <div className="flex w-full shrink-0 flex-col gap-4 border-b border-gray-800 bg-gray-950 p-4 md:w-80 md:overflow-y-auto md:border-r md:border-b-0">
        <div>
          <h1 className="text-lg font-bold text-gray-100 mb-1">Tutorial Videos</h1>
          <p className="text-xs text-gray-400">
            Add YouTube tutorials to watch inside the app
          </p>
        </div>

        <VideoSearch onAddVideo={handleAdd} />

        {videoIds.length > 0 && (
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              My Playlist
            </h2>
            <div className="space-y-2">
              {videoIds.map((id) => (
                <div
                  key={id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                    activeId === id
                      ? 'border-indigo-500 bg-indigo-950'
                      : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                  }`}
                  onClick={() => setActiveId(id)}
                >
                  <span className="flex items-center gap-2 text-sm text-gray-300 font-mono truncate">
                    <Play size={12} className="text-indigo-400 shrink-0" />
                    {id}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeVideoId(id)
                      if (activeId === id) {
                        setActiveId(videoIds.find((v) => v !== id) ?? null)
                      }
                    }}
                    className="shrink-0 text-gray-600 hover:text-red-400 transition-colors ml-2"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main video area */}
      <div className="flex-1 p-6 overflow-y-auto">
        {activeId ? (
          <div>
            <VideoPlayer videoId={activeId} />
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3">
              <p className="text-sm text-gray-300">
                Like this lesson? Turn it into a chord sheet with strumming, lyrics and tab.
              </p>
              <button
                onClick={() => openImport(`https://youtu.be/${activeId}`)}
                className="flex shrink-0 items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <Wand2 size={15} /> Break it down
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-4">
              <Play size={32} className="text-gray-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-400 mb-2">No video selected</h2>
            <p className="text-sm text-gray-600 max-w-xs">
              Paste a YouTube lesson in the sidebar to watch it here and break it down into a chord sheet.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
