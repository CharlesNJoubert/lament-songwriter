import { GoogleGenerativeAI, SchemaType, type ResponseSchema } from '@google/generative-ai'

/** What Gemini returns for a tutorial video. Mirrored in renderer/src/types/ipc.ts. */
export interface VideoAnalysis {
  title: string
  artist: string
  key: string
  tempo: number
  timeSignature: string
  capo: number
  tuning: string
  difficulty: string
  chart: string
  strummingPatterns: {
    name: string
    beats: { direction: 'down' | 'up' | 'muted' | 'rest'; accent: boolean; subdivision: '4' | '8' | '16' }[]
  }[]
  tabs: {
    section: string
    chord: string
    notes: { string: number; fret: number; duration: 'w' | 'h' | 'q' | '8' | '16' }[]
  }[]
  sections: { name: string; startSeconds: number }[]
  chordShapes: { name: string; frets: string }[]
  notes: string
}

const S = SchemaType

const schema: ResponseSchema = {
  type: S.OBJECT,
  properties: {
    title: { type: S.STRING },
    artist: { type: S.STRING },
    key: { type: S.STRING, description: 'Key as a chord name in the shapes played (relative to tuning and capo), e.g. Em' },
    tempo: {
      type: S.INTEGER,
      description:
        'BPM of the beat as counted in timeSignature (quarter note in 3/4 or 4/4, dotted quarter in 6/8). ' +
        'Measure it from the full-band or full-speed playthrough, not the slowed-down teaching parts.'
    },
    timeSignature: {
      type: S.STRING,
      description: 'e.g. 4/4, 3/4, 6/8. A swung or triplet-feel 3/4 is still 3/4; say so in notes.'
    },
    capo: { type: S.INTEGER, description: '0 for no capo' },
    tuning: { type: S.STRING, description: 'e.g. Standard (E A D G B E), D Standard, Drop D' },
    difficulty: { type: S.STRING, description: 'Beginner, Intermediate or Advanced' },
    chart: {
      type: S.STRING,
      description:
        'The full song as a chord chart. Each section starts with a line like "Verse 1:" or "Chorus:". ' +
        'Lyric lines carry chords in square brackets placed immediately before the syllable where the chord changes, ' +
        'e.g. "[Em]Come all you [D]weary". Instrumental lines are only chords, e.g. "[Em] [D] [C] [G/B]". ' +
        'Every chord is assumed to last exactly one bar. When a chord lasts longer or shorter, add its length in beats ' +
        'after a colon, e.g. "[Em:2]" for two beats or "[D:8]" for two bars of 4/4, so the chart can be played along ' +
        'with a metronome bar for bar. Write each bar of a repeated chord as its own marker or give its full length.'
    },
    strummingPatterns: {
      type: S.ARRAY,
      items: {
        type: S.OBJECT,
        properties: {
          name: { type: S.STRING, description: 'Include the section it is used for, e.g. "Verse strum"' },
          beats: {
            type: S.ARRAY,
            description: 'Exactly one bar, in order. Sum of durations must fill the bar.',
            items: {
              type: S.OBJECT,
              properties: {
                direction: { type: S.STRING, format: 'enum', enum: ['down', 'up', 'muted', 'rest'] },
                accent: { type: S.BOOLEAN },
                subdivision: { type: S.STRING, format: 'enum', enum: ['4', '8', '16'] }
              },
              required: ['direction', 'accent', 'subdivision']
            }
          }
        },
        required: ['name', 'beats']
      }
    },
    tabs: {
      type: S.ARRAY,
      description:
        'One entry per bar of the main riff or picking pattern, as taught. Frets are relative to the capo/tuning used in the video.',
      items: {
        type: S.OBJECT,
        properties: {
          section: { type: S.STRING },
          chord: { type: S.STRING },
          notes: {
            type: S.ARRAY,
            items: {
              type: S.OBJECT,
              properties: {
                string: { type: S.INTEGER, description: '1 = high e, 6 = low E' },
                fret: { type: S.INTEGER },
                duration: { type: S.STRING, format: 'enum', enum: ['w', 'h', 'q', '8', '16'] }
              },
              required: ['string', 'fret', 'duration']
            }
          }
        },
        required: ['section', 'chord', 'notes']
      }
    },
    chordShapes: {
      type: S.ARRAY,
      description:
        'The exact shape the teacher frets for every chord name used in the chart, as played in the video.',
      items: {
        type: S.OBJECT,
        properties: {
          name: { type: S.STRING, description: 'Chord name exactly as written in the chart' },
          frets: {
            type: S.STRING,
            description:
              'Six frets from low E to high e, x for muted, e.g. "x5400x" or "022000". Use hyphens when any fret is 10 or higher, e.g. "x-10-12-12-x-x".'
          }
        },
        required: ['name', 'frets']
      }
    },
    sections: {
      type: S.ARRAY,
      description: 'Where each song section is taught or played in the video.',
      items: {
        type: S.OBJECT,
        properties: { name: { type: S.STRING }, startSeconds: { type: S.INTEGER } },
        required: ['name', 'startSeconds']
      }
    },
    notes: { type: S.STRING, description: 'Short practice tips from the teacher, as plain sentences' }
  },
  required: [
    'title', 'artist', 'key', 'tempo', 'timeSignature', 'capo', 'tuning', 'difficulty',
    'chart', 'strummingPatterns', 'tabs', 'chordShapes', 'sections', 'notes'
  ]
}

const PROMPT = `You are an experienced guitar teacher transcribing a YouTube guitar lesson so a student can practise the song from a chord sheet.

Watch the fretting hand and listen to the audio. Use the chord names and shapes exactly as taught in the video (relative to any capo or alternate tuning the teacher uses), and say which tuning and capo that requires.

Return:
- the song details (title, artist, key, tempo, time signature, capo, tuning, difficulty)
- the complete chord chart with every section in song order and the chords placed over the right syllables
- the exact fret shape of every chord as the teacher plays it (sliding or unusual voicings included)
- each strumming or picking pattern as one bar of beats
- tablature for the main riff, intro or picking pattern, one entry per bar
- the start time of each section in the video
- the teacher's key tips in a few short sentences

If something is not shown in the video, give your best transcription and keep it consistent with the chords that are shown.`

export function youtubeId(input: string): string | null {
  const s = input.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  try {
    const u = new URL(s)
    if (u.hostname === 'youtu.be') return u.pathname.slice(1, 12) || null
    if (u.hostname.endsWith('youtube.com') || u.hostname.endsWith('youtube-nocookie.com')) {
      const v = u.searchParams.get('v')
      if (v) return v.slice(0, 11)
      const m = /\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(u.pathname)
      if (m) return m[1]
    }
  } catch {
    // not a URL
  }
  return null
}

// Rolling alias, so it never points at a retired model.
const FALLBACK_MODEL = 'gemini-flash-lite-latest'

const isBusy = (err: unknown): boolean =>
  /503|overloaded|high demand|unavailable/i.test(err instanceof Error ? err.message : String(err))

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

async function runOnce(apiKey: string, modelName: string, videoId: string): Promise<VideoAnalysis> {
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.2 }
  })
  const result = await model.generateContent([
    { fileData: { fileUri: `https://www.youtube.com/watch?v=${videoId}`, mimeType: 'video/*' } },
    { text: PROMPT }
  ])
  const text = result.response.text()
  try {
    return JSON.parse(text) as VideoAnalysis
  } catch {
    throw new Error('The AI reply was not valid song data. Try again, or try a different model in Settings.')
  }
}

/**
 * Analyse a video, retrying once and then a lighter fallback model when Gemini
 * is busy (503). Returns which model answered so the app can say so.
 */
export async function analyseVideo(
  apiKey: string,
  modelName: string,
  videoId: string
): Promise<{ analysis: VideoAnalysis; model: string }> {
  const attempts = [modelName, modelName, ...(modelName === FALLBACK_MODEL ? [] : [FALLBACK_MODEL])]
  let lastErr: unknown
  for (let i = 0; i < attempts.length; i++) {
    try {
      return { analysis: await runOnce(apiKey, attempts[i], videoId), model: attempts[i] }
    } catch (err) {
      lastErr = err
      if (!isBusy(err)) throw err
      await sleep(4000 * (i + 1))
    }
  }
  throw lastErr
}
