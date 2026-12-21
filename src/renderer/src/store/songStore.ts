import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SongData, PanelId, StrummingPattern } from '../types/song'
import {
  DEFAULT_SONG,
  THE_LIST_SONG,
  THE_LIST_LYRICS,
  LEGACY_THE_LIST_LYRICS,
  DEFAULT_LYRICS,
  LEGACY_DEFAULT_LYRICS,
  CHORUS_PATTERN,
  createBlankSong
} from '../data/defaultSong'

interface SongStore {
  songs: SongData[]
  activeSongId: string
  song: SongData
  activePanel: PanelId
  selectedChord: string

  // Song list management
  switchSong: (id: string) => void
  createSong: () => void
  duplicateSong: (id: string) => void
  deleteSong: (id: string) => void

  // Active song mutations
  setActivePanel: (panel: PanelId) => void
  setLyrics: (lyrics: string) => void
  setTitle: (title: string) => void
  setSelectedChord: (chord: string) => void
  addVideoId: (videoId: string) => void
  removeVideoId: (videoId: string) => void
  addStrummingPattern: (pattern: StrummingPattern) => void
  addSong: (song: SongData) => void
}

function patchActive(songs: SongData[], id: string, patch: Partial<SongData>): SongData[] {
  return songs.map((s) => (s.id === id ? { ...s, ...patch } : s))
}

export const useSongStore = create<SongStore>()(
  persist(
    (set, get) => ({
      songs: [DEFAULT_SONG, THE_LIST_SONG],
      activeSongId: DEFAULT_SONG.id,
      song: DEFAULT_SONG,
      activePanel: 'practise' as PanelId,
      selectedChord: 'Em',

      switchSong: (id) => {
        const song = get().songs.find((s) => s.id === id)
        if (song) set({ activeSongId: id, song })
      },

      addSong: (song) =>
        set((state) => ({ songs: [...state.songs, song], activeSongId: song.id, song })),

      createSong: () => {
        const id = Date.now().toString(36)
        const blank = createBlankSong(id)
        set((state) => ({
          songs: [...state.songs, blank],
          activeSongId: id,
          song: blank
        }))
      },

      duplicateSong: (id) => {
        const src = get().songs.find((s) => s.id === id)
        if (!src) return
        const newId = Date.now().toString(36)
        const copy: SongData = { ...src, id: newId, title: `${src.title} (copy)` }
        set((state) => ({
          songs: [...state.songs, copy],
          activeSongId: newId,
          song: copy
        }))
      },

      deleteSong: (id) => {
        const { songs, activeSongId } = get()
        if (songs.length === 1) return // always keep at least one
        const next = songs.filter((s) => s.id !== id)
        const nextActive = activeSongId === id ? next[0] : next.find((s) => s.id === activeSongId)!
        set({ songs: next, activeSongId: nextActive.id, song: nextActive })
      },

      setActivePanel: (panel) => set({ activePanel: panel }),
      setSelectedChord: (chord) => set({ selectedChord: chord }),

      setTitle: (title) =>
        set((state) => {
          const song = { ...state.song, title }
          return { song, songs: patchActive(state.songs, state.activeSongId, { title }) }
        }),

      setLyrics: (lyrics) =>
        set((state) => {
          const song = { ...state.song, lyrics }
          return { song, songs: patchActive(state.songs, state.activeSongId, { lyrics }) }
        }),

      addVideoId: (videoId) =>
        set((state) => {
          if (state.song.videoIds.includes(videoId)) return {}
          const videoIds = [...state.song.videoIds, videoId]
          const song = { ...state.song, videoIds }
          return { song, songs: patchActive(state.songs, state.activeSongId, { videoIds }) }
        }),

      removeVideoId: (videoId) =>
        set((state) => {
          const videoIds = state.song.videoIds.filter((v) => v !== videoId)
          const song = { ...state.song, videoIds }
          return { song, songs: patchActive(state.songs, state.activeSongId, { videoIds }) }
        }),

      addStrummingPattern: (pattern) =>
        set((state) => {
          const strummingPatterns = [...state.song.strummingPatterns, pattern]
          const song = { ...state.song, strummingPatterns }
          return { song, songs: patchActive(state.songs, state.activeSongId, { strummingPatterns }) }
        })
    }),
    {
      name: 'lament-songs',
      version: 4,
      partialize: (state) => ({ songs: state.songs, activeSongId: state.activeSongId }),
      migrate: (persisted, version) => {
        const state = persisted as { songs?: SongData[]; activeSongId?: string }
        let songs = state.songs ?? [DEFAULT_SONG]

        // → v2: add preset songs missing from older saves (only once, so a
        // preset the user deleted later stays deleted).
        if (version < 2) {
          const presets = [DEFAULT_SONG, THE_LIST_SONG]
          songs = [...songs]
          for (const preset of presets) {
            if (!songs.find((s) => s.id === preset.id)) songs.splice(presets.indexOf(preset), 0, preset)
          }
        }

        // → v3: write chords into the bundled song's lyrics (only if never
        // edited) and fix its chorus strum, which was one eighth-note short.
        if (version < 3) {
          songs = songs.map((s) => {
            if (s.id !== DEFAULT_SONG.id) return s
            const lyrics = s.lyrics === LEGACY_DEFAULT_LYRICS ? DEFAULT_LYRICS : s.lyrics
            const strummingPatterns = s.strummingPatterns.map((p) =>
              p.name === CHORUS_PATTERN.name && p.beats.length === 7 ? CHORUS_PATTERN : p
            )
            return { ...s, lyrics, strummingPatterns }
          })
        }

        // → v4: write chords into The List's lyrics (only if never edited).
        if (version < 4) {
          songs = songs.map((s) =>
            s.id === THE_LIST_SONG.id && s.lyrics === LEGACY_THE_LIST_LYRICS ? { ...s, lyrics: THE_LIST_LYRICS } : s
          )
        }

        return { ...state, songs } as SongStore
      },
      // `song` is not persisted: rebuild it from the saved list so the active
      // song (and its edits) survive a restart.
      merge: (persisted, current) => {
        // zustand passes undefined when nothing is saved yet (first launch).
        const p = (persisted ?? {}) as Partial<SongStore>
        const songs = p.songs?.length ? p.songs : current.songs
        const song = songs.find((s) => s.id === p.activeSongId) ?? songs[0]
        return { ...current, songs, activeSongId: song.id, song }
      }
    }
  )
)
