import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

/**
 * App settings saved in the user-data folder. The Google key is encrypted with
 * the OS keychain when available and never sent to the renderer.
 */
interface StoredSettings {
  googleKey?: string // base64 of encrypted (or plain, if no keychain) key
  encrypted?: boolean
  model?: string
}

export interface PublicSettings {
  hasGoogleKey: boolean
  keySource: 'settings' | 'env' | null
  model: string
  defaultModel: string
  /** False when the OS has no keychain, so a saved key would be stored unencrypted. */
  encryptionAvailable: boolean
}

export const DEFAULT_MODEL = 'gemini-flash-latest'

const file = (): string => join(app.getPath('userData'), 'settings.json')

function read(): StoredSettings {
  try {
    if (existsSync(file())) return JSON.parse(readFileSync(file(), 'utf8'))
  } catch {
    // Corrupt file: start fresh rather than crash.
  }
  return {}
}

function write(s: StoredSettings): void {
  writeFileSync(file(), JSON.stringify(s, null, 2), 'utf8')
}

function storedKey(): string | undefined {
  const s = read()
  if (!s.googleKey) return undefined
  const buf = Buffer.from(s.googleKey, 'base64')
  try {
    return s.encrypted ? safeStorage.decryptString(buf) : buf.toString('utf8')
  } catch {
    return undefined
  }
}

export function getGoogleKey(): string | undefined {
  return storedKey() || process.env.GOOGLE_API_KEY || undefined
}

export function getModel(): string {
  return read().model || process.env.GEMINI_MODEL || DEFAULT_MODEL
}

export function getPublicSettings(): PublicSettings {
  const fromSettings = !!storedKey()
  const fromEnv = !!process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY !== 'your-google-ai-key-here'
  return {
    hasGoogleKey: fromSettings || fromEnv,
    keySource: fromSettings ? 'settings' : fromEnv ? 'env' : null,
    model: getModel(),
    defaultModel: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    encryptionAvailable: safeStorage.isEncryptionAvailable()
  }
}

export function saveSettings(patch: { googleKey?: string | null; model?: string | null }): PublicSettings {
  const s = read()
  if (patch.googleKey === null || patch.googleKey === '') {
    delete s.googleKey
    delete s.encrypted
  } else if (patch.googleKey) {
    const key = patch.googleKey.trim()
    if (safeStorage.isEncryptionAvailable()) {
      s.googleKey = safeStorage.encryptString(key).toString('base64')
      s.encrypted = true
    } else {
      s.googleKey = Buffer.from(key, 'utf8').toString('base64')
      s.encrypted = false
    }
  }
  if (patch.model === null || patch.model === '') delete s.model
  else if (patch.model) s.model = patch.model.trim()
  write(s)
  return getPublicSettings()
}
