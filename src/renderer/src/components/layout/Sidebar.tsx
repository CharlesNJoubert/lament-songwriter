import {
  Music2,
  FileMusic,
  Hand,
  Waves,
  Youtube,
  Sparkles,
  Guitar,
  BookOpen,
  Fingerprint,
  ListMusic,
  Settings
} from 'lucide-react'
import { useSongStore } from '../../store/songStore'
import { PanelId } from '../../types/song'

type Item = { id: PanelId; icon: React.ReactNode; label: string }

// Grouped by what you are doing: playing the song, writing it, or learning theory.
const GROUPS: { name: string; items: Item[] }[] = [
  {
    name: 'Play',
    items: [
      { id: 'practise', icon: <ListMusic size={19} />, label: 'Practise' },
      { id: 'chords', icon: <Hand size={19} />, label: 'Chords' },
      { id: 'strumming', icon: <Waves size={19} />, label: 'Strumming' },
      { id: 'fingerpicking', icon: <Fingerprint size={19} />, label: 'Fingerpicking' },
      { id: 'tabs', icon: <Music2 size={19} />, label: 'Guitar Tabs' },
      { id: 'sheet', icon: <FileMusic size={19} />, label: 'Sheet Music' },
      { id: 'videos', icon: <Youtube size={19} />, label: 'Videos' }
    ]
  },
  { name: 'Write', items: [{ id: 'lyrics', icon: <Sparkles size={19} />, label: 'AI Lyrics' }] },
  { name: 'Learn', items: [{ id: 'theory', icon: <BookOpen size={19} />, label: 'Theory' }] }
]

function NavButton({ id, icon, label }: Item) {
  const isActive = useSongStore((s) => s.activePanel === id)
  const setActivePanel = useSongStore((s) => s.setActivePanel)
  return (
    <button
      onClick={() => setActivePanel(id)}
      className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-150 ${
        isActive ? 'bg-gray-800 text-indigo-200' : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
      }`}
      title={label}
      aria-current={isActive ? 'page' : undefined}
    >
      <span className="shrink-0">{icon}</span>
      <span className="hidden whitespace-nowrap text-sm font-medium xl:inline">{label}</span>
    </button>
  )
}

export default function Sidebar() {
  return (
    <nav className="flex w-14 shrink-0 flex-col border-r border-gray-800 bg-gray-950 xl:w-48">
      <div className="flex items-center gap-2.5 px-3 py-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600">
          <Guitar size={16} className="text-white" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-2">
        {GROUPS.map((g) => (
          <div key={g.name} className="flex flex-col gap-0.5">
            <span className="hidden px-2.5 pb-1 text-xs text-gray-600 xl:block">{g.name}</span>
            <div className="mx-2 mb-1 border-t border-gray-800 xl:hidden" />
            {g.items.map((item) => (
              <NavButton key={item.id} {...item} />
            ))}
          </div>
        ))}
      </div>

      <div className="border-t border-gray-800 p-2">
        <NavButton id="settings" icon={<Settings size={19} />} label="Settings" />
      </div>
    </nav>
  )
}
