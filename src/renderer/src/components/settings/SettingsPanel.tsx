import { useEffect, useState } from 'react'
import { Check, KeyRound } from 'lucide-react'
import { AppSettings } from '../../types/ipc'

const MODELS = [
  { id: 'gemini-flash-latest', note: 'Fast and free. Good default.' },
  { id: 'gemini-flash-lite-latest', note: 'Quicker and lighter. Try it when Flash is busy.' },
  { id: 'gemini-pro-latest', note: 'Most careful transcriptions. Slower, lower free limits.' }
]

export default function SettingsPanel() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [key, setKey] = useState('')
  const [saved, setSaved] = useState('')
  const desktop = !!window.api?.getSettings

  useEffect(() => {
    if (desktop) void window.api.getSettings().then(setSettings)
  }, [desktop])

  const save = async (patch: Parameters<typeof window.api.saveSettings>[0], message: string) => {
    const next = await window.api.saveSettings(patch)
    setSettings(next)
    setSaved(message)
    setTimeout(() => setSaved(''), 2500)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl px-8 py-10">
        <h1 className="font-serif text-3xl font-semibold text-gray-50">Settings</h1>

        {!desktop && (
          <p className="mt-6 rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-gray-300">
            Settings are saved by the desktop app. Start it with <code className="text-indigo-300">npm run dev</code>.
          </p>
        )}

        <section className="mt-8 rounded-xl border border-gray-800 bg-gray-900 p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-100">
            <KeyRound size={18} className="text-indigo-300" /> Google AI key
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-400">
            Gemini watches YouTube lessons and helps with lyrics. A key is free, with no card needed. Get one at{' '}
            <button
              onClick={() => window.api?.openExternal('https://aistudio.google.com/apikey')}
              className="text-indigo-300 underline underline-offset-2 hover:text-indigo-200"
            >
              aistudio.google.com
            </button>
            .{' '}
            {settings?.encryptionAvailable === false
              ? 'This computer has no system keychain the app can use, so a saved key is kept unencrypted in the app’s settings file. It is only sent to Google.'
              : 'It is stored encrypted with your system keychain and only sent to Google.'}
          </p>

          <p className="mt-4 text-sm text-gray-300">
            {settings?.keySource === 'settings' && 'A key is saved.'}
            {settings?.keySource === 'env' && 'Using the key from your .env file. Saving one here replaces it.'}
            {settings && !settings.keySource && 'No key yet.'}
          </p>

          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (key.trim()) void save({ googleKey: key.trim() }, 'Key saved').then(() => setKey(''))
            }}
          >
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder={settings?.hasGoogleKey ? 'Paste a new key to replace it' : 'AIza…'}
              disabled={!desktop}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!desktop || !key.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              Save key
            </button>
          </form>
          {settings?.keySource === 'settings' && (
            <button
              onClick={() => void save({ googleKey: null }, 'Key removed')}
              className="mt-3 text-sm text-gray-400 underline underline-offset-2 hover:text-red-300"
            >
              Remove saved key
            </button>
          )}
        </section>

        <section className="mt-6 rounded-xl border border-gray-800 bg-gray-900 p-6">
          <h2 className="text-lg font-semibold text-gray-100">Gemini model</h2>
          <div className="mt-4 space-y-2">
            {MODELS.map((m) => {
              const active = settings?.model === m.id
              return (
                <button
                  key={m.id}
                  disabled={!desktop}
                  onClick={() => void save({ model: m.id }, `Using ${m.id}`)}
                  className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                    active ? 'border-indigo-500 bg-indigo-500/10' : 'border-gray-800 hover:border-gray-600'
                  }`}
                >
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-gray-100">{m.id}</span>
                    <span className="block text-xs text-gray-400">{m.note}</span>
                  </span>
                  {active && <Check size={16} className="text-indigo-300" />}
                </button>
              )
            })}
          </div>
        </section>

        {saved && (
          <p className="mt-4 flex items-center gap-2 text-sm text-indigo-200" role="status">
            <Check size={14} /> {saved}
          </p>
        )}
      </div>
    </div>
  )
}
