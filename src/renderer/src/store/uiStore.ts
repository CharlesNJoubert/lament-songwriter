import { create } from 'zustand'

/** Transient UI state that should not be saved. */
interface UIStore {
  importOpen: boolean
  importUrl: string
  openImport: (url?: string) => void
  closeImport: () => void
}

export const useUIStore = create<UIStore>()((set) => ({
  importOpen: false,
  importUrl: '',
  openImport: (url = '') => set({ importOpen: true, importUrl: url }),
  closeImport: () => set({ importOpen: false })
}))
