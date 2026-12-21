import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ChordStyle = 'written' | 'easier' | 'power'

/** Per-song practice settings: how you play it, not what the song is. */
export interface SongPractice {
  transpose: number
  /** Unset = use the capo the song was written for. */
  capo?: number
  /** @deprecated replaced by chordStyle; still read for older saved settings. */
  simplify: boolean
  chordStyle?: ChordStyle
  scale?: string
  /** Practice tempo as a percentage of the song tempo. */
  tempoPct: number
  pattern?: string
}

export const DEFAULT_PRACTICE: SongPractice = { transpose: 0, simplify: false, tempoPct: 100 }

interface PracticeStore {
  bySong: Record<string, SongPractice>
  fontSize: number
  scrollSpeed: number
  subdivide: boolean
  update: (songId: string, patch: Partial<SongPractice>) => void
  set: (patch: Partial<Omit<PracticeStore, 'bySong' | 'update' | 'set'>>) => void
}

export const usePracticeStore = create<PracticeStore>()(
  persist(
    (set) => ({
      bySong: {},
      fontSize: 19,
      scrollSpeed: 3,
      subdivide: false,
      update: (songId, patch) =>
        set((s) => ({
          bySong: { ...s.bySong, [songId]: { ...DEFAULT_PRACTICE, ...s.bySong[songId], ...patch } }
        })),
      set: (patch) => set(patch)
    }),
    { name: 'practice-prefs' }
  )
)

export function useSongPractice(songId: string): SongPractice {
  return usePracticeStore((s) => s.bySong[songId]) ?? DEFAULT_PRACTICE
}
