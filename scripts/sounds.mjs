import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { effectCues, shotVariants, shotTimbres } from '../src/sound-cues.ts'
import { fieldVoices } from './instrument-tones.mjs'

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

function arrangementWave(notes) {
  const duration = Math.max(...notes.map(note => note.time + note.length))
  const samples = new Float64Array(Math.round(duration * rate))
  for (const part of notes) {
    const { voice, midi, time: start, length, gain, drive } = part
    const { decay, tone } = voices[voice]
    const attack = part.attack ?? voices[voice].attack
    const level = gain * voices[voice].gain
    const frequency = pitch(midi) * tau
    const first = Math.ceil(start * rate)
    const end = Math.min(samples.length, Math.ceil((start + length) * rate))
    for (let frame = first; frame < end; frame++) {
      const age = frame / rate - start
      if (age < 0 || age >= length) continue
      const edge = Math.min(1, age / attack, (length - age) / .026)
      samples[frame] += level * edge * Math.exp(-decay * age / length) * tone(age * frequency, age, drive)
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

export async function writeSounds(path) {
  const clips = [
    ...Object.entries(cues).map(([id, cue]) => [id, () => cueWave(id, cue)]),
    ...Object.keys(voices).flatMap(voice => [
      ...shotTiers.map((tier, index) => [`shot-${voice}-${index}`, () => shotWave(voice, tier)]),
      [`shot-${voice}-reply`, () => replyWave(voice)],
    ]),
    ...Object.entries(motifs).map(([id, notes]) => [id, () => arrangementWave(notes)]),
  ]
  const expected = new Set([...effectCues,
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
