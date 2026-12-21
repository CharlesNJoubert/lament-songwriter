import { SongData, StrummingPattern } from '../types/song'

/** Lyrics of the bundled song before chords were written into them (for migration). */
export const LEGACY_DEFAULT_LYRICS = `How Long (Psalm 13)

Verse 1:
How long will you forget me, Lord
How long will you hide your face
I'm wrestling with my own thoughts
Sorrow fills my days

Verse 2:
How long will my enemy
Stand over me and win
A kingdom set against one man
And they're laughing at my trembling

Chorus:
So look on me and answer
Light the darkness in my eyes
Before I close them in the dark
Before the morning I don't rise

Verse 3:
I never got the reason
Why the dark has lasted long
But I have trusted in your love
So I will sing the only song I know

Outro:
He has been good to me
He has been good to me`

export const DEFAULT_LYRICS = `How Long (Psalm 13)

Verse 1:
[Em]How long will you for[Cmaj7]get me, Lord
[G]How long will you [D/F#]hide your face
[Em]I'm wrestling with my [Cmaj7]own thoughts
[G]Sorrow fills my [D/F#]days

Verse 2:
[Em]How long will my [Cmaj7]enemy
[G]Stand over me and [D/F#]win
[Em]A kingdom set a[Cmaj7]gainst one man
[G]And they're laughing at my [D/F#]trembling

Chorus:
[G]So look on me and [D]answer
[Em]Light the darkness [C]in my eyes
[G]Before I close them [D]in the dark
[Em]Before the morning [C]I don't rise

Verse 3:
[Em]I never got the [Cmaj7]reason
[G]Why the dark has [D/F#]lasted long
[Em]But I have trusted [Cmaj7]in your love
[G]So I will sing the only [D/F#]song I know

Outro:
[Am]He has been [B7]good to [Em]me
[Am]He has been [B7]good to [Em]me`

/** D – D U – U D U: eight eighth-notes, with rests on the "&" of 1 and on beat 3. */
export const CHORUS_PATTERN: StrummingPattern = {
  name: 'D DU UDU (Chorus)',
  beats: [
    { subdivision: '8', direction: 'down', accent: 'accent' },
    { subdivision: '8', direction: 'rest', accent: 'normal' },
    { subdivision: '8', direction: 'down', accent: 'normal' },
    { subdivision: '8', direction: 'up', accent: 'normal' },
    { subdivision: '8', direction: 'rest', accent: 'normal' },
    { subdivision: '8', direction: 'up', accent: 'normal' },
    { subdivision: '8', direction: 'down', accent: 'accent' },
    { subdivision: '8', direction: 'up', accent: 'normal' }
  ]
}

export const DEFAULT_SONG: SongData = {
  id: 'default',
  title: 'How Long (Psalm 13)',
  key: 'Em',
  timeSignature: [4, 4],
  tempo: 80,
  chordProgression: ['Em', 'Cmaj7', 'G', 'D/F#'],
  videoIds: [],
  measures: [
    // ── VERSE ──────────────────────────────────────────
    {
      id: 'm-v1', chordName: 'Em', sectionLabel: 'Verse',
      notesVF: [
        { keys: ['e/3'], duration: 'q' }, { keys: ['g/3'], duration: 'q' },
        { keys: ['b/3'], duration: 'q' }, { keys: ['e/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 0 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 0 }], duration: 'q' },
        { positions: [{ str: 1, fret: 0 }], duration: 'q' }
      ]
    },
    {
      id: 'm-v2', chordName: 'Cmaj7',
      notesVF: [
        { keys: ['c/3'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
        { keys: ['g/3'], duration: 'q' }, { keys: ['b/3'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 3 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 0 }], duration: 'q' },
        { positions: [{ str: 2, fret: 0 }], duration: 'q' }
      ]
    },
    {
      id: 'm-v3', chordName: 'G',
      notesVF: [
        { keys: ['g/2'], duration: 'q' }, { keys: ['b/2'], duration: 'q' },
        { keys: ['g/3'], duration: 'q' }, { keys: ['d/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 3 }], duration: 'q' },
        { positions: [{ str: 5, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 0 }], duration: 'q' },
        { positions: [{ str: 1, fret: 3 }], duration: 'q' }
      ]
    },
    {
      id: 'm-v4', chordName: 'D/F#',
      notesVF: [
        { keys: ['f/2'], duration: 'q' }, { keys: ['d/3'], duration: 'q' },
        { keys: ['a/3'], duration: 'q' }, { keys: ['d/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 2 }], duration: 'q' },
        { positions: [{ str: 4, fret: 0 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 3 }], duration: 'q' }
      ]
    },

    // ── PRE-CHORUS ──────────────────────────────────────
    {
      id: 'm-pc1', chordName: 'Am', sectionLabel: 'Pre-Chorus',
      notesVF: [
        { keys: ['a/2'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
        { keys: ['a/3'], duration: 'q' }, { keys: ['c/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 0 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 1 }], duration: 'q' }
      ]
    },
    {
      id: 'm-pc2', chordName: 'Bm',
      notesVF: [
        { keys: ['b/2'], duration: 'q' }, { keys: ['f/3'], duration: 'q' },
        { keys: ['b/3'], duration: 'q' }, { keys: ['d/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 2 }], duration: 'q' },
        { positions: [{ str: 4, fret: 4 }], duration: 'q' },
        { positions: [{ str: 3, fret: 4 }], duration: 'q' },
        { positions: [{ str: 2, fret: 3 }], duration: 'q' }
      ]
    },
    {
      id: 'm-pc3', chordName: 'C',
      notesVF: [
        { keys: ['c/3'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
        { keys: ['g/3'], duration: 'q' }, { keys: ['c/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 3 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 0 }], duration: 'q' },
        { positions: [{ str: 2, fret: 1 }], duration: 'q' }
      ]
    },
    {
      id: 'm-pc4', chordName: 'D',
      notesVF: [
        { keys: ['d/3'], duration: 'q' }, { keys: ['a/3'], duration: 'q' },
        { keys: ['d/4'], duration: 'q' }, { keys: ['f/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 4, fret: 0 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 3 }], duration: 'q' },
        { positions: [{ str: 1, fret: 2 }], duration: 'q' }
      ]
    },

    // ── CHORUS ──────────────────────────────────────────
    {
      id: 'm-c1', chordName: 'G', sectionLabel: 'Chorus',
      notesVF: [
        { keys: ['g/2'], duration: 'q' }, { keys: ['b/2'], duration: 'q' },
        { keys: ['g/3'], duration: 'q' }, { keys: ['d/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 3 }], duration: 'q' },
        { positions: [{ str: 5, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 0 }], duration: 'q' },
        { positions: [{ str: 1, fret: 3 }], duration: 'q' }
      ]
    },
    {
      id: 'm-c2', chordName: 'D',
      notesVF: [
        { keys: ['d/3'], duration: 'q' }, { keys: ['a/3'], duration: 'q' },
        { keys: ['d/4'], duration: 'q' }, { keys: ['f/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 4, fret: 0 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 3 }], duration: 'q' },
        { positions: [{ str: 1, fret: 2 }], duration: 'q' }
      ]
    },
    {
      id: 'm-c3', chordName: 'Em',
      notesVF: [
        { keys: ['e/3'], duration: 'q' }, { keys: ['g/3'], duration: 'q' },
        { keys: ['b/3'], duration: 'q' }, { keys: ['e/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 0 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 0 }], duration: 'q' },
        { positions: [{ str: 1, fret: 0 }], duration: 'q' }
      ]
    },
    {
      id: 'm-c4', chordName: 'C',
      notesVF: [
        { keys: ['c/3'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
        { keys: ['g/3'], duration: 'q' }, { keys: ['c/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 3 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 0 }], duration: 'q' },
        { positions: [{ str: 2, fret: 1 }], duration: 'q' }
      ]
    },

    // ── TURNAROUND ──────────────────────────────────────
    {
      id: 'm-t1', chordName: 'Am', sectionLabel: 'Turnaround',
      notesVF: [
        { keys: ['a/2'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
        { keys: ['a/3'], duration: 'q' }, { keys: ['c/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 0 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 1 }], duration: 'q' }
      ]
    },
    {
      id: 'm-t2', chordName: 'B7',
      notesVF: [
        { keys: ['b/2'], duration: 'q' }, { keys: ['d/3'], duration: 'q' },
        { keys: ['a/3'], duration: 'q' }, { keys: ['b/3'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 5, fret: 2 }], duration: 'q' },
        { positions: [{ str: 4, fret: 1 }], duration: 'q' },
        { positions: [{ str: 3, fret: 2 }], duration: 'q' },
        { positions: [{ str: 1, fret: 2 }], duration: 'q' }
      ]
    },
    {
      id: 'm-t3', chordName: 'Em',
      notesVF: [
        { keys: ['e/3'], duration: 'q' }, { keys: ['g/3'], duration: 'q' },
        { keys: ['b/3'], duration: 'q' }, { keys: ['e/4'], duration: 'q' }
      ],
      tabNotes: [
        { positions: [{ str: 6, fret: 0 }], duration: 'q' },
        { positions: [{ str: 4, fret: 2 }], duration: 'q' },
        { positions: [{ str: 2, fret: 0 }], duration: 'q' },
        { positions: [{ str: 1, fret: 0 }], duration: 'q' }
      ]
    }
  ],
  strummingPatterns: [
    {
      name: 'Travis Picking (Verse)',
      beats: [
        { subdivision: '8', direction: 'down', accent: 'accent' },
        { subdivision: '8', direction: 'up', accent: 'normal' },
        { subdivision: '8', direction: 'down', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'normal' },
        { subdivision: '8', direction: 'down', accent: 'accent' },
        { subdivision: '8', direction: 'up', accent: 'normal' },
        { subdivision: '8', direction: 'down', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'normal' }
      ]
    },
    {
      name: CHORUS_PATTERN.name,
      beats: CHORUS_PATTERN.beats
    },
    {
      name: 'Slow Lament (D — DU)',
      beats: [
        { subdivision: '4', direction: 'down', accent: 'accent' },
        { subdivision: '4', direction: 'rest', accent: 'normal' },
        { subdivision: '8', direction: 'down', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'normal' }
      ]
    },
    {
      name: 'Build (DDUUDU)',
      beats: [
        { subdivision: '8', direction: 'down', accent: 'accent' },
        { subdivision: '8', direction: 'down', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'normal' },
        { subdivision: '8', direction: 'down', accent: 'normal' },
        { subdivision: '8', direction: 'up', accent: 'accent' }
      ]
    }
  ],
  lyrics: DEFAULT_LYRICS
}

export function createBlankSong(id: string): SongData {
  return {
    id,
    title: 'Untitled Song',
    key: 'Em',
    timeSignature: [4, 4],
    tempo: 80,
    chordProgression: ['Em', 'G', 'D', 'C'],
    videoIds: [],
    measures: [
      {
        id: `${id}-m1`, chordName: 'Em', sectionLabel: 'Verse',
        notesVF: [
          { keys: ['e/3'], duration: 'q' }, { keys: ['g/3'], duration: 'q' },
          { keys: ['b/3'], duration: 'q' }, { keys: ['e/4'], duration: 'q' }
        ],
        tabNotes: [
          { positions: [{ str: 6, fret: 0 }], duration: 'q' },
          { positions: [{ str: 4, fret: 2 }], duration: 'q' },
          { positions: [{ str: 2, fret: 0 }], duration: 'q' },
          { positions: [{ str: 1, fret: 0 }], duration: 'q' }
        ]
      },
      {
        id: `${id}-m2`, chordName: 'G',
        notesVF: [
          { keys: ['g/2'], duration: 'q' }, { keys: ['b/2'], duration: 'q' },
          { keys: ['g/3'], duration: 'q' }, { keys: ['d/4'], duration: 'q' }
        ],
        tabNotes: [
          { positions: [{ str: 6, fret: 3 }], duration: 'q' },
          { positions: [{ str: 5, fret: 2 }], duration: 'q' },
          { positions: [{ str: 3, fret: 0 }], duration: 'q' },
          { positions: [{ str: 1, fret: 3 }], duration: 'q' }
        ]
      },
      {
        id: `${id}-m3`, chordName: 'D',
        notesVF: [
          { keys: ['d/3'], duration: 'q' }, { keys: ['a/3'], duration: 'q' },
          { keys: ['d/4'], duration: 'q' }, { keys: ['f/4'], duration: 'q' }
        ],
        tabNotes: [
          { positions: [{ str: 4, fret: 0 }], duration: 'q' },
          { positions: [{ str: 3, fret: 2 }], duration: 'q' },
          { positions: [{ str: 2, fret: 3 }], duration: 'q' },
          { positions: [{ str: 1, fret: 2 }], duration: 'q' }
        ]
      },
      {
        id: `${id}-m4`, chordName: 'C',
        notesVF: [
          { keys: ['c/3'], duration: 'q' }, { keys: ['e/3'], duration: 'q' },
          { keys: ['g/3'], duration: 'q' }, { keys: ['c/4'], duration: 'q' }
        ],
        tabNotes: [
          { positions: [{ str: 5, fret: 3 }], duration: 'q' },
          { positions: [{ str: 4, fret: 2 }], duration: 'q' },
          { positions: [{ str: 3, fret: 0 }], duration: 'q' },
          { positions: [{ str: 2, fret: 1 }], duration: 'q' }
        ]
      }
    ],
    strummingPatterns: DEFAULT_SONG.strummingPatterns,
    lyrics: ''
  }
}

export const SUGGESTED_SEARCHES = [
  'Em Travis fingerpicking lament guitar tutorial',
  'E minor Travis picking beginner guitar',
  'D DU UDU strumming pattern guitar tutorial',
  'Psalm 13 lament song worship guitar',
  'Dustin Kensrue guitar fingerpicking style',
  'Bon Iver fingerpicking technique guitar'
]
