// Browser-only dev server for the renderer (UI work without the Electron binary).
//
// It also injects a stand-in for the Electron preload bridge (window.api) so the
// YouTube import can be tested end to end: the page calls this dev server, which
// runs the same src/main/videoAnalysis.ts the desktop app uses, with the key
// from .env. Settings are read-only here. None of this ships with the app.
import 'dotenv/config'
import { resolve } from 'path'
import { mkdirSync, writeFileSync } from 'fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { analyseVideo, youtubeId } from '../src/main/videoAnalysis.ts'

const root = resolve(import.meta.dirname, '../src/renderer')
const model = () => process.env.GEMINI_MODEL || 'gemini-flash-latest'
const hasKey = () => !!process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY !== 'your-google-ai-key-here'

const SHIM = `
if (!window.api) {
  const json = (r) => r.json()
  window.api = {
    analyseVideo: (url) =>
      fetch('/__dev/analyse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) }).then(json),
    getSettings: () => fetch('/__dev/settings').then(json),
    saveSettings: () => fetch('/__dev/settings').then(json),
    openExternal: (u) => window.open(u, '_blank'),
    exportSong: (name, json) =>
      fetch('/__dev/export-song', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, json }) }).then(json => json.json()),
    generateLyrics: async () => {},
    onLyricsChunk: (cb) => { setTimeout(() => cb({ type: 'error', error: 'AI lyrics need the desktop app.' }), 0); return () => {} }
  }
  console.info('[dev] window.api stand-in active (browser preview)')
}
`

function devBridge() {
  return {
    name: 'dev-electron-bridge',
    apply: 'serve',
    transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/__dev/api-shim.js' }, injectTo: 'head-prepend' }],
    configureServer(server) {
      server.middlewares.use('/__dev/api-shim.js', (_req, res) => {
        res.setHeader('content-type', 'text/javascript')
        res.end(SHIM)
      })
      server.middlewares.use('/__dev/settings', (_req, res) => {
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ hasGoogleKey: hasKey(), keySource: hasKey() ? 'env' : null, model: model(), defaultModel: model(), encryptionAvailable: false }))
      })
      // Saves an exported song under .claude/exports/ (git-ignored), same-origin only.
      server.middlewares.use('/__dev/export-song', async (req, res) => {
        const origin = req.headers.origin
        if (req.method !== 'POST' || !String(req.headers['content-type'] || '').startsWith('application/json') || (origin && !['http://localhost:5174', 'http://127.0.0.1:5174'].includes(origin))) {
          res.statusCode = 403
          return res.end('{"ok":false}')
        }
        let body = ''
        for await (const chunk of req) body += chunk
        const { name, json } = JSON.parse(body || '{}')
        const dir = resolve(import.meta.dirname, 'exports')
        mkdirSync(dir, { recursive: true })
        const path = resolve(dir, `${String(name || 'song').replace(/[^\w .-]+/g, '-')}.json`)
        writeFileSync(path, String(json), 'utf8')
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ ok: true, path }))
      })
      server.middlewares.use('/__dev/analyse', async (req, res) => {
        const send = (o, status = 200) => {
          res.statusCode = status
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify(o))
        }
        // Only the preview page itself may spend the Gemini key: POST + JSON
        // (forces a CORS preflight cross-site) from this server's own origin.
        const origin = req.headers.origin
        const own = [`http://localhost:5174`, `http://127.0.0.1:5174`]
        if (req.method !== 'POST' || !String(req.headers['content-type'] || '').startsWith('application/json') || (origin && !own.includes(origin))) {
          return send({ ok: false, error: 'Forbidden' }, 403)
        }
        let body = ''
        for await (const chunk of req) body += chunk
        try {
          const { url } = JSON.parse(body || '{}')
          const id = youtubeId(url || '')
          if (!hasKey()) return send({ ok: false, error: 'No GOOGLE_API_KEY in .env.' })
          if (!id) return send({ ok: false, error: 'That does not look like a YouTube link. Paste the full video URL.' })
          const out = await analyseVideo(process.env.GOOGLE_API_KEY, model(), id)
          send({ ok: true, videoId: id, analysis: out.analysis, model: out.model, requestedModel: model() })
        } catch (err) {
          send({ ok: false, error: err instanceof Error ? err.message : String(err) })
        }
      })
    }
  }
}

export default defineConfig({
  root,
  resolve: { alias: { '@renderer': resolve(root, 'src') } },
  plugins: [react(), tailwindcss(), devBridge()],
  server: { port: 5174, strictPort: true }
})
