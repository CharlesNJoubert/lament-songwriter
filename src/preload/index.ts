import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

contextBridge.exposeInMainWorld('electron', electronAPI)

contextBridge.exposeInMainWorld('api', {
  generateLyrics: (req: unknown) => ipcRenderer.invoke('lyrics:generate', req),

  onLyricsChunk: (cb: (chunk: unknown) => void) => {
    const listener = (_: unknown, chunk: unknown) => cb(chunk)
    ipcRenderer.on('lyrics:chunk', listener)
    return () => ipcRenderer.removeListener('lyrics:chunk', listener)
  },

  openExternal: (url: string) => ipcRenderer.send('shell:openExternal', url),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch: unknown) => ipcRenderer.invoke('settings:set', patch),
  analyseVideo: (url: string) => ipcRenderer.invoke('video:analyse', url),
  exportSong: (name: string, json: string) => ipcRenderer.invoke('song:export', name, json),
  importSongFile: () => ipcRenderer.invoke('song:importFile'),
  takePendingSong: () => ipcRenderer.invoke('song:takePending')
})
