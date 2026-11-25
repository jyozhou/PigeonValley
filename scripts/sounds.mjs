import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { effectCues, coreMusicCues, shotVariants, shotTimbres } from '../src/sound-cues.ts'
import { fieldVoices } from './instrument-tones.mjs'
import { flightSeals } from '../src/flight-song.ts'

const rate = 16000
const tau = Math.PI * 2
const cues = {
  hit: { from: 774, to: 453, duration: .075, gain: .13, voice: 'bell' },
  hurt: { from: 218, to: 93, duration: .22, gain: .28, voice: 'pluck' },
  warning: { from: 443, to: 499, duration: .16, gain: .10, voice: 'bell' },
  dry: { from: 311, to: 193, duration: .065, gain: .12, voice: 'pluck' },
  clear: { from: 523, to: 784, duration: .54, gain: .16, voice: 'bell' },
  confirm: { from: 647, to: 810, duration: .085, gain: .12, voice: 'bell' },
}

const voices = {
  ...fieldVoices,
  harp: {
    midi: 74, reply: 7, length: .12, attack: .0035, decay: 3.6, gain: .23,
    tone: (phase, time, drive) =>
      Math.sin(phase) + (.38 + .2 * drive) * Math.sin(phase * 2.007) * Math.exp(-30 * time)
      + .18 * Math.sin(phase * 3.012) * Math.exp(-54 * time),
  },
  zither: {
    midi: 69, reply: -7, length: .13, attack: .003, decay: 3.8, gain: .20,
    tone: (phase, time, drive) => {
      const bent = phase + .8 * (1 - Math.exp(-80 * time))
      return .76 * Math.sin(bent) + (.53 + .17 * drive) * Math.sin(bent * 2.015) * Math.exp(-10 * time)
        + .23 * Math.sin(bent * 3.04) * Math.exp(-39 * time) + .14 * Math.sin(bent * 4.12) * Math.exp(-64 * time)
    },
  },
  reed: {
    midi: 76, reply: 3, length: .14, attack: .010, decay: 1.9, gain: .19,
    tone: (phase, time, drive) => {
      const flutter = phase - .32 * (1 - Math.exp(-44 * time)) + .105 * Math.sin(39 * time)
      const breath = Math.sin(7331 * time) * Math.sin(10883 * time)
      return Math.sin(flutter) + (.16 + .15 * drive) * Math.sin(flutter * 3) + .08 * breath * Math.exp(-14 * time)
    },
  },
  horn: {
    midi: 57, reply: 5, length: .16, attack: .013, decay: 2.0, gain: .21,
    tone: (phase, time, drive) => {
      const bloom = phase - 1.3 * (1 - Math.exp(-37 * time)) + .16 * Math.sin(31 * time)
      return .84 * Math.sin(bloom) + (.38 + .17 * drive) * Math.sin(bloom * 2)
        + .26 * Math.sin(bloom * 3) * Math.exp(-9 * time) + .1 * Math.sin(bloom * 4) * Math.exp(-18 * time)
    },
  },
  chime: {
    midi: 79, reply: -5, length: .14, attack: .004, decay: 2.9, gain: .15,
    tone: (phase, time, drive) =>
      .88 * Math.sin(phase) + (.32 + .18 * drive) * Math.sin(phase * 2.404) * Math.exp(-19 * time)
      + .24 * Math.sin(phase * 1.497) * Math.exp(-28 * time) + .17 * Math.sin(phase * 3.887) * Math.exp(-43 * time),
  },
  drum: {
    midi: 55, reply: 7, length: .14, attack: .0035, decay: 3.4, gain: .24,
    tone: (phase, time, drive) => {
      const drop = phase + (1.75 + drive) * (1 - Math.exp(-43 * time))
      return Math.sin(drop) + .45 * Math.sin(drop * 1.646) * Math.exp(-36 * time)
        + .36 * Math.sin(drop * 2.52) * Math.exp(-45 * time) + .1 * Math.sin(drop * 5.1) * Math.exp(-128 * time)
    },
  },
}

const shotTiers = [
  { extra: 0, drive: .18, gain: 1, harmonies: [] },
  { extra: .042, drive: .44, gain: 1.08, harmonies: [
    { interval: 7, delay: .026, length: .68, gain: .45 },
  ] },
  { extra: .081, drive: .7, gain: 1.17, harmonies: [
    { interval: -12, delay: 0, length: .63, gain: .56 },
    { interval: 7, delay: .037, length: .76, gain: .49 },
  ] },
  { extra: .135, drive: 1, gain: 1.23, harmonies: [
    { interval: -12, delay: 0, length: .82, gain: .65 },
    { interval: 7, delay: .034, length: .8, gain: .58 },
    { interval: 12, delay: .068, length: .72, gain: .36 },
  ] },
]

const note = (voice, midi, time, length, gain, drive = .32) => ({ voice, midi, time, length, gain, drive })
const motifs = {
  ...Object.fromEntries(Object.entries(flightSeals).map(([id,score])=>[
    'seal-'+id,[note('harp',score.bass,0,.37,.53),note('harp',score.bass+7,score.beat*2,.30,.30),
      ...score.notes.map(([at,midi,length])=>note(score.voice,midi,score.beat*at,score.beat*length+.07,.94))],
  ])),
  'flock-whistle':[note('reed',78,0,.13,.54),note('reed',85,.17,.20,.48)],
  'flock-shift':[note('drum',48,0,.14,.69),note('drum',55,.16,.12,.60),note('horn',60,.35,.28,.45)],
  'flock-reed':[note('harp',74,0,.17,.65),note('reed',81,.11,.12,.42),note('harp',83,.26,.24,.53)],
  'flock-ferry':[note('chime',86,0,.30,.52),note('horn',59,.23,.25,.33),note('chime',81,.39,.23,.45)],
  'flock-hour':[note('zither',73,0,.12,.58),note('zither',68,.11,.12,.52),note('chime',80,.30,.26,.49)],
  'flock-beacon':[note('horn',62,0,.24,.43),note('reed',74,.19,.18,.41),note('harp',81,.38,.26,.54)],
  'vane-song':[note('reed',79,0,.11,.50,.20),note('reed',86,.066,.15,.54,.18)],
  'bellows-draw':[note('drum',49,0,.105,.70,.20),note('horn',55,.03,.14,.35,.12)],
  'bellows-fire':[note('drum',43,0,.17,.72,.68),note('horn',50,.04,.22,.60,.65),note('zither',62,.091,.14,.37,.38)],
  'basin-song':[note('chime',69,0,.24,.73,.15),note('chime',81,.09,.31,.51,.12),note('reed',76,.14,.21,.29,.18)],
  'reed-lift':[note('zither',60,0,.074,.74,.42),note('harp',67,.036,.095,.61),note('reed',79,.096,.14,.42,.16)],
  'ice-hairline':[note('chime',93,0,.066,.81,.53),note('chime',87,.061,.091,.58,.32),note('chime',94,.137,.17,.36,.2)],
  'ice-ground':[note('drum',47,0,.14,.64,.52),note('chime',82,.013,.15,.7,.45),note('chime',75,.062,.2,.45,.32)],
  'brass-shutter':[note('chime',68,0,.07,.50,.64),note('drum',55,.022,.055,.37,.27)],
  'post-answer':[note('reed',76,0,.068,.54,.17),note('harp',83,.081,.14,.61,.32)],
  'ink-dry':[note('zither',74,0,.065,.54,.20),note('harp',74,.028,.06,.34,.16)],
  'ink-answer':[note('zither',74,0,.092,.63,.26),note('harp',81,.053,.13,.72,.28)],
  'chick-sparrow':[note('reed',87,0,.054,.72),note('reed',92,.08,.076,.61),note('harp',87,.09,.05,.35)],
  'chick-tern':[note('reed',79,0,.16,.66,.24),note('reed',87,.14,.12,.71,.34),note('reed',84,.23,.13,.58)],
  'chick-starling':[note('reed',86,0,.035,.76),note('harp',89,.051,.042,.62),note('reed',87,.111,.056,.69),note('reed',94,.19,.12,.62)],
  'nest-home':[note('harp',71,0,.19,.68),note('reed',78,.14,.16,.7),note('harp',83,.32,.35,.77),note('chime',90,.38,.32,.4)],
  'charge-step-1': [note('chime', 74, 0, .088, .74)],
  'charge-step-2': [note('chime', 76, 0, .090, .82)],
  'charge-step-3': [note('chime', 81, 0, .103, .87)],
  'charge-step-4': [note('chime', 83, 0, .106, .81)],
  'charge-step-5': [note('chime', 86, 0, .111, .77)],
  'charge-step-6': [note('chime', 88, 0, .113, .73)],
  'charge-step-7': [note('chime', 79, 0, .111, .78), note('harp', 86, .032, .081, .47)],
  'charge-step-8': [note('chime', 83, 0, .115, .74), note('harp', 88, .035, .089, .44)],
  'charge-step-9': [note('chime', 86, 0, .121, .71), note('harp', 91, .036, .096, .41)],
  'charge-ready': [note('chime', 81, 0, .145, .76), note('harp', 86, .033, .142, .70)],
  guard: [note('drum', 62, 0, .086, .70), note('chime', 74, .009, .145, 1.15, .55)],
  stomp: [note('drum', 50, 0, .138, 1.18, .8), note('zither', 62, .017, .106, .44)],
  ricochet: [note('drum', 59, 0, .052, .43), note('chime', 84, .011, .115, .72), note('chime', 79, .048, .085, .36)],
  pickup: [note('harp', 76, 0, .092, .74), note('chime', 81, .041, .140, .91)],
  portal: [note('horn', 57, 0, .196, .60), note('harp', 69, .051, .180, .64), note('chime', 76, .104, .202, .84)],
  'boss-phase': [note('drum', 45, 0, .232, .94), note('horn', 50, .052, .235, .96, .73), note('horn', 57, .134, .187, .56, .89)],
  'warn-sweep': [note('chime', 72, 0, .195, .97), note('chime', 67, .121, .255, .85), note('horn', 55, .153, .245, .58)],
  'warn-forge': [note('drum', 47, 0, .118, .80), note('drum', 52, .078, .120, .75),
    note('drum', 57, .159, .138, .70), note('horn', 45, .174, .234, .45)],
  'warn-tide': [note('reed', 66, 0, .264, .63), note('chime', 73, .069, .207, .73), note('chime', 81, .186, .236, .82)],
  'warn-reply': [note('harp', 86, 0, .102, .72), note('chime', 79, .025, .144, .9)],
  'warn-hive': [note('reed',65,0,.08,.8,.8),note('reed',68,.055,.07,.8,.88),note('reed',75,.12,.15,.92,.9)],
  'warn-glass': [note('chime',88,0,.075,.9),note('zither',79,.018,.06,.57),note('drum',52,.145,.12,.92)],
  'warn-clock': [note('drum',49,0,.064,.95),note('chime',61,.008,.065,.64),note('chime',73,.15,.14,.91)],
  'warn-wind': [note('horn',62,0,.27,.82),note('reed',74,.035,.11,.65),note('reed',69,.13,.16,.72)],
  'warn-twin': [note('zither',63,0,.066,.95),note('zither',63,.153,.068,.80),note('chime',75,.159,.12,.6)],
  cadence: [note('harp',67,0,.10,.72),note('harp',71,.045,.12,.72),note('chime',74,.088,.16,.94)],
  'tide-echo': [note('chime', 69, 0, .56, .91), note('chime', 76, .26, .71, 1.08), note('harp', 76, .47, .50, .24)],
  homecoming: [note('harp', 62, 0, .54, .74), note('harp', 69, .11, .51, .81), note('reed', 74, .24, .71, .76),
    note('chime', 78, .47, .71, .76), note('harp', 86, .59, .66, .61)],
}

// Each measure pairs chord pitches with melody entries in beats, MIDI pitch, length and optional accent.
const scores = {
  title: {
    beat: .425, meter: 4,
    lead: { voice: 'harp', gain: .59, attack: .008, tail: .16, echo: { delay: .72, gain: .23 } },
    bass: { voice: 'horn', gain: .27, attack: .11, pattern: [[0, 0, 2.2], [2.48, 0, 1.08, .51]] },
    backing: { voice: 'harp', gain: .29, attack: .019, pattern: [[.46, 1, 1.49], [1.22, 2, 1.7, .7], [2.85, 3, 1.15, .68]] },
    phrases: [
      [
        [[50, 57, 66, 69], [[0, 74, 1.02], [1.05, 69, .63, .77], [1.82, 71, .52], [2.52, 66, 1.21, .88]]],
        [[47, 62, 66, 69], [[.18, 74, .88], [1.38, 78, .63], [2.23, 81, .69], [3.16, 76, .82, .75]]],
        [[43, 59, 62, 69], [[0, 74, 1.03], [1.19, 71, .72], [2.07, 67, 1.08, .86], [3.46, 69, .42, .67]]],
        [[45, 57, 64, 73], [[0, 76, .72], [.93, 73, .78], [2.03, 71, 1.5, .69]]],
      ],
      [
        [[43, 59, 62, 66], [[0, 71, .88], [1.18, 74, .67], [2.2, 79, 1.04], [3.41, 78, .55, .69]]],
        [[42, 57, 62, 69], [[0, 76, .49, .82], [.94, 78, .94], [2.42, 69, 1.31, .83]]],
        [[40, 55, 59, 62], [[.22, 67, .67], [1.01, 71, .69], [1.86, 74, 1.12], [3.11, 71, .62, .69]]],
        [[45, 57, 64, 66], [[0, 73, 1.1], [1.61, 76, .82, .76], [2.81, 69, 1.44, .68]]],
      ],
    ],
  },
  valley: {
    beat: .381, meter: 4,
    lead: { voice: 'reed', gain: .61, attack: .043, tail: .06, echo: { delay: .67, gain: .15 } },
    bass: { voice: 'harp', gain: .32, attack: .025, pattern: [[0, 0, 1.38], [2, 0, 1.22, .75], [3.48, 1, .5, .4]] },
    backing: { voice: 'zither', gain: .22, attack: .012, pattern: [[.52, 1, .97], [1.5, 3, .84, .68], [2.5, 2, .84], [3.3, 3, .9, .64]] },
    phrases: [
      [
        [[43, 55, 59, 62], [[0, 67, .82], [1, 71, .34, .86], [1.5, 74, .87], [2.63, 76, .45], [3.32, 74, .55, .7]]],
        [[40, 55, 59, 62], [[.14, 71, .77], [1.13, 67, .56], [1.93, 69, 1.17], [3.39, 71, .48, .68]]],
        [[48, 55, 60, 64], [[0, 72, .89], [1.19, 76, .62], [2.12, 74, .47, .74], [2.83, 72, .87]]],
        [[50, 57, 62, 66], [[.12, 69, 1.16], [1.53, 66, .75], [2.7, 74, .93, .83]]],
      ],
      [
        [[48, 55, 60, 64], [[0, 76, .81], [1.12, 79, .64], [1.97, 81, .69], [2.96, 79, .38, .77], [3.5, 76, .44]]],
        [[47, 55, 62, 67], [[.16, 74, 1.43], [1.89, 71, .57], [2.68, 67, 1.19, .84]]],
        [[45, 55, 60, 64], [[.38, 69, .62], [1.32, 72, 1.08], [2.53, 71, .53, .73], [3.28, 69, .65, .9]]],
        [[50, 57, 62, 71], [[0, 66, .79], [1, 69, .55], [1.86, 74, 1.1], [3.16, 69, .8, .81]]],
      ],
    ],
  },
  hollow: {
    beat: .528, meter: 3,
    lead: { voice: 'chime', gain: .77, attack: .025, tail: .25, echo: { delay: .89, gain: .27 } },
    bass: { voice: 'horn', gain: .29, attack: .14, pattern: [[0, 0, 2.83]] },
    backing: { voice: 'drum', gain: .23, attack: .011, pattern: [[.48, 1, .69], [1.63, 2, .7, .51], [2.51, 1, .62, .72]] },
    phrases: [
      [
        [[45, 52, 57, 60], [[0, 57, 1.4], [1.66, 60, .62], [2.58, 64, .51, .7]]],
        [[43, 52, 55, 59], [[.1, 67, 1.12], [1.48, 64, .63], [2.47, 59, .56, .73]]],
        [[41, 48, 53, 57], [[.34, 60, 1.46], [2.1, 65, .87]]],
        [[40, 47, 52, 56], [[0, 64, .85, .8], [1.1, 59, .59], [2.02, 56, .85, .84]]],
      ],
      [
        [[38, 45, 53, 57], [[0, 62, 1.03], [1.23, 65, .81], [2.33, 69, .88]]],
        [[41, 48, 53, 57], [[.28, 72, 1.38], [1.88, 67, .42, .75], [2.56, 65, .59, .71]]],
        [[40, 45, 52, 57], [[.14, 64, .72], [1.1, 60, 1.28], [2.56, 57, .63, .7]]],
        [[40, 47, 52, 56], [[0, 59, .86], [1.09, 64, 1.28, .88], [2.46, 56, .61, .67]]],
      ],
    ],
  },
  tidal: {
    beat: .565, meter: 3,
    lead: { voice: 'chime', gain: .59, attack: .046, tail: .38, echo: { delay: 1.33, gain: .33 } },
    bass: { voice: 'reed', gain: .22, attack: .2, pattern: [[0, 0, 3.14]] },
    backing: { voice: 'harp', gain: .24, attack: .032, pattern: [[.61, 1, 1.46], [1.43, 3, 1.55, .76], [2.33, 2, 1.52, .64]] },
    phrases: [
      [
        [[45, 57, 61, 64], [[.07, 69, 1.48], [1.91, 76, 1.2, .86]]],
        [[42, 54, 57, 61], [[.15, 73, 1.05], [1.71, 69, 1.19, .73]]],
        [[38, 54, 57, 61], [[.42, 74, 1.12], [1.96, 71, 1.01]]],
        [[47, 54, 57, 62], [[.08, 66, 1.26], [1.62, 69, 1.61, .79]]],
      ],
      [
        [[38, 54, 61, 64], [[0, 74, 1.1], [1.48, 78, 1.65], [2.83, 76, .65, .53]]],
        [[40, 59, 61, 66], [[.22, 71, 1.57], [1.93, 73, 1.04, .81]]],
        [[49, 56, 59, 64], [[.32, 76, 1.17], [1.79, 68, 1.16, .72]]],
        [[40, 57, 59, 66], [[.08, 71, 1.24], [1.61, 66, 1.69, .72]]],
      ],
    ],
  },
}

function wave(duration, sample) {
  const count = Math.round(duration * rate)
  const wav = Buffer.alloc(44 + count * 2)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(count * 2, 40)
  for (let i = 0; i < count; i++) {
    const amplitude = Math.max(-1, Math.min(1, sample(i / rate)))
    wav.writeInt16LE(Math.round(32767 * amplitude), 44 + i * 2)
  }
  return wav
}

function timbre(voice, phase, time) {
  if (voice === 'bell') return Math.sin(phase) + .32 * Math.sin(phase * 2.38) * Math.exp(-13 * time)
  return Math.sin(phase) + .37 * Math.sin(phase * 2.008) * Math.exp(-8 * time) + .12 * Math.sin(phase * 3)
}

function cueWave(id, { from, to, duration, gain, voice }) {
  let phase = 0
  return wave(duration, time => {
    const step = time / duration
    const hz = id === 'clear' ? (step < .26 ? from : step < .49 ? 659 : to) : from + (to - from) * step
    const attack = Math.min(1, time / .004)
    const decay = (1 - step) ** 2.2
    phase += tau * hz / rate
    return gain * attack * decay * timbre(voice, phase, time)
  })
}

const pitch = midi => 440 * 2 ** ((midi - 69) / 12)

function arrangementWave(notes, loopDuration) {
  const duration = loopDuration ?? Math.max(...notes.map(note => note.time + note.length))
  const samples = new Float64Array(Math.round(duration * rate))
  for (const part of notes) {
    const { voice, midi, time: start, length, gain, drive } = part
    const { decay, tone } = voices[voice]
    const attack = part.attack ?? voices[voice].attack
    const level = gain * voices[voice].gain
    const frequency = pitch(midi) * tau
    const first = Math.ceil(start * rate)
    const end = Math.ceil((start + length) * rate)
    for (let frame = first; frame < end; frame++) {
      const age = frame / rate - start
      if (age < 0 || age >= length) continue
      const edge = Math.min(1, age / attack, (length - age) / .026)
      // A held note or echo can carry across the end of a looping score.
      const index = loopDuration ? frame % samples.length : frame
      if (index >= samples.length) break
      samples[index] += level * edge * Math.exp(-decay * age / length) * tone(age * frequency, age, drive)
    }
  }
  return wave(duration, time => samples[Math.round(time * rate)])
}

function shotWave(voice, { extra, drive, gain, harmonies }) {
  const { midi, length: tapLength } = voices[voice]
  const length = tapLength + extra
  const notes = harmonies.map(tone => note(voice, midi + tone.interval, tone.delay, length * tone.length, tone.gain, drive))
  return arrangementWave([note(voice, midi, 0, length, gain, drive), ...notes])
}

function replyWave(voice) {
  const { midi, reply, length } = voices[voice]
  return arrangementWave([note(voice, midi + reply, 0, length * .92, .92, .22)])
}

function scoreWave({ phrases, meter, beat, lead, bass, backing }) {
  const notes = []
  const measures = phrases.flat()
  for (const [measure, [chord, melody]] of measures.entries()) {
    const time = measure * meter * beat
    for (const [offset, midi, beats, accent = 1] of melody) {
      const start = time + offset * beat
      const length = beats * beat + lead.tail
      const gain = lead.gain * accent
      notes.push({ ...note(lead.voice, midi, start, length, gain), attack: lead.attack })
      const echo = note(lead.voice, midi, start + lead.echo.delay * beat, length + .14, gain * lead.echo.gain)
      notes.push({ ...echo, attack: Math.max(.036, lead.attack) })
    }
    for (const layer of [bass, backing]) {
      for (const [offset, chordTone, beats, accent = 1] of layer.pattern) {
        const part = note(layer.voice, chord[chordTone], time + offset * beat, beats * beat, layer.gain * accent)
        notes.push({ ...part, attack: layer.attack })
      }
    }
  }
  return arrangementWave(notes, measures.length * meter * beat)
}

export async function writeSounds(path, includeCoreMusic = true) {
  const core = includeCoreMusic ? Object.entries(scores) : []
  const clips = [
    ...Object.entries(cues).map(([id, cue]) => [id, () => cueWave(id, cue)]),
    ...Object.keys(voices).flatMap(voice => [
      ...shotTiers.map((tier, index) => [`shot-${voice}-${index}`, () => shotWave(voice, tier)]),
      [`shot-${voice}-reply`, () => replyWave(voice)],
    ]),
    ...Object.entries(motifs).map(([id, notes]) => [id, () => arrangementWave(notes)]),
    ...core.map(([id, score]) => ['music-' + id, () => scoreWave(score)]),
  ]
  const expected = new Set([...effectCues, ...(includeCoreMusic ? coreMusicCues.map(id => 'music-' + id) : []),
    ...shotTimbres.flatMap(voice => shotVariants.map(variant => `shot-${voice}-${variant}`))])
  for (const [id] of clips) if (!expected.delete(id)) throw new Error('Unknown or repeated sound asset ' + id)
  if (expected.size) throw new Error('Missing sound assets ' + [...expected].join(', '))
  await mkdir(path, { recursive: true })
  await Promise.all(clips.map(([id, generate]) => writeFile(`${path}/${id}.wav`, generate())))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Expected a sound output directory')
  await writeSounds(process.argv[2])
}
