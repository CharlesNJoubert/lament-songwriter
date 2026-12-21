// Shared by the desktop main process and the mobile (Capacitor) build, so it
// must not import Electron or Node APIs.

export interface LyricRequest {
  context: string
  prompt: string
  key?: string
  tempo?: number
  moods?: string[]
}

export const NO_KEY =
  'No Google AI key yet. Open Settings and paste a free key from aistudio.google.com.'

export function buildPrompt(req: LyricRequest): string {
  const moods = req.moods?.length ? req.moods.join(', ') : 'melancholic, longing'
  const key = req.key || 'Em'
  const tempo = req.tempo || 80

  return `You are a compassionate lament song lyricist with deep emotional sensitivity. The song is in the key of ${key}, tempo ${tempo} BPM.
Mood: ${moods}.

Current lyrics:
---
${req.context || '(empty — no lyrics written yet)'}
---

Task: ${req.prompt}

Write only the lyric output. No commentary, no explanation, no labels. Just the raw lyrics.`
}

export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  // SDK errors read "Error fetching from …/models/x:generateContent: [404 Not Found] …", so
  // match the bracketed status, never bare words that also appear in the URL.
  if (/API key not valid|API_KEY_INVALID|\[40[13]\b/i.test(msg)) return 'Google rejected the API key. Check it in Settings.'
  if (/\[503\b|high demand|overloaded/i.test(msg)) return 'Gemini is busy right now. Try again in a few minutes.'
  if (/\[404\b/.test(msg) && /model/i.test(msg)) return 'That Gemini model is not available. Pick another in Settings.'
  if (/\[429\b|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) return 'Free-tier limit reached. Wait a minute and try again.'
  return msg || 'Unknown error from the AI'
}
