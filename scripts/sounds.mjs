import { mkdir, writeFile } from 'node:fs/promises'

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
  harp: {
    midi: 74, length: .12, attack: .0035, decay: 3.6, gain: .23,
    tone: (phase, time, drive) =>
      Math.sin(phase) + (.38 + .2 * drive) * Math.sin(phase * 2.007) * Math.exp(-30 * time)
      + .18 * Math.sin(phase * 3.012) * Math.exp(-54 * time),
  },
  zither: {
    midi: 69, length: .13, attack: .003, decay: 3.8, gain: .20,
    tone: (phase, time, drive) => {
      const bent = phase + .8 * (1 - Math.exp(-80 * time))
      return .76 * Math.sin(bent) + (.53 + .17 * drive) * Math.sin(bent * 2.015) * Math.exp(-10 * time)
        + .23 * Math.sin(bent * 3.04) * Math.exp(-39 * time) + .14 * Math.sin(bent * 4.12) * Math.exp(-64 * time)
    },
  },
  reed: {
    midi: 76, length: .14, attack: .010, decay: 1.9, gain: .19,
    tone: (phase, time, drive) => {
      const flutter = phase - .32 * (1 - Math.exp(-44 * time)) + .105 * Math.sin(39 * time)
      const breath = Math.sin(7331 * time) * Math.sin(10883 * time)
      return Math.sin(flutter) + (.16 + .15 * drive) * Math.sin(flutter * 3) + .08 * breath * Math.exp(-14 * time)
    },
  },
  horn: {
    midi: 57, length: .16, attack: .013, decay: 2.0, gain: .21,
    tone: (phase, time, drive) => {
      const bloom = phase - 1.3 * (1 - Math.exp(-37 * time)) + .16 * Math.sin(31 * time)
      return .84 * Math.sin(bloom) + (.38 + .17 * drive) * Math.sin(bloom * 2)
        + .26 * Math.sin(bloom * 3) * Math.exp(-9 * time) + .1 * Math.sin(bloom * 4) * Math.exp(-18 * time)
    },
  },
  chime: {
    midi: 79, length: .14, attack: .004, decay: 2.9, gain: .15,
    tone: (phase, time, drive) =>
      .88 * Math.sin(phase) + (.32 + .18 * drive) * Math.sin(phase * 2.404) * Math.exp(-19 * time)
      + .24 * Math.sin(phase * 1.497) * Math.exp(-28 * time) + .17 * Math.sin(phase * 3.887) * Math.exp(-43 * time),
  },
  drum: {
    midi: 55, length: .14, attack: .0035, decay: 3.4, gain: .24,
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
  'charge-step-1': [note('chime', 74, 0, .088, .74)],
  'charge-step-2': [note('chime', 76, 0, .090, .82)],
  'charge-step-3': [note('chime', 81, 0, .103, .87)],
  'charge-ready': [note('chime', 81, 0, .145, .76), note('harp', 86, .033, .142, .70)],
  guard: [note('drum', 62, 0, .086, .70), note('chime', 74, .009, .145, 1.15, .55)],
  stomp: [note('drum', 50, 0, .138, 1.18, .8), note('zither', 62, .017, .106, .44)],
  pickup: [note('harp', 76, 0, .092, .74), note('chime', 81, .041, .140, .91)],
  portal: [note('horn', 57, 0, .196, .60), note('harp', 69, .051, .180, .64), note('chime', 76, .104, .202, .84)],
  'boss-phase': [note('drum', 45, 0, .232, .94), note('horn', 50, .052, .235, .96, .73), note('horn', 57, .134, .187, .56, .89)],
  'tide-echo': [note('chime', 69, 0, .56, .91), note('chime', 76, .26, .71, 1.08), note('harp', 76, .47, .50, .24)],
}

const melodies = {
  title: { notes: [62, 69, 71, 66, 62, 69, 74, 76, 71, 69, 66, 64], bass: [50, 47, 43, 45], beat: .62 },
  valley: { notes: [64, 67, 69, 71, 74, 71, 69, 67, 69, 71, 67, 64], bass: [52, 48, 55, 50], beat: .45 },
  hollow: { notes: [57, 60, 64, 67, 64, 60, 55, 57, 62, 65, 64, 60], bass: [45, 41, 43, 40], beat: .56 },
  tidal: { notes: [69, 76, 74, 71, 66, 69, 64, 71, 72, 76, 74, 66], bass: [45, 42, 40, 47], beat: .72, voice: 'bell' },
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
  if (voice === 'wind') return Math.sin(phase + .11 * Math.sin(32 * time)) + .18 * Math.sin(phase * 3) + .024 * Math.sin(11638 * time)
  return Math.sin(phase) + .37 * Math.sin(phase * 2.008) * Math.exp(-8 * time) + .12 * Math.sin(phase * 3)
}

function cueWave(id, { from, to, duration, gain, voice }) {
  let phase = 0
  return wave(duration, time => {
    const step = time / duration
    const hz = id === 'clear' ? (step < .26 ? from : step < .49 ? 659 : to) : from + (to - from) * step
    const attack = Math.min(1, time / (voice === 'wind' ? .02 : .004))
    const decay = (1 - step) ** (voice === 'wind' ? 1.6 : 2.2)
    phase += tau * hz / rate
    return gain * attack * decay * timbre(voice, phase, time)
  })
}

const pitch = midi => 440 * 2 ** ((midi - 69) / 12)

function arrangementWave(notes) {
  const duration = Math.max(...notes.map(note => note.time + note.length))
  const parts = notes.map(({ voice, midi, time, length, gain, drive }) => ({
    ...voices[voice], frequency: pitch(midi) * tau, start: time, length, level: gain * voices[voice].gain, drive,
  }))
  return wave(duration, time => {
    let mix = 0
    for (const { frequency, start, attack, decay, length, level, drive, tone } of parts) {
      const age = time - start
      if (age < 0 || age >= length) continue
      const edge = Math.min(1, age / attack, (length - age) / .026)
      mix += level * edge * Math.exp(-decay * age / length) * tone(age * frequency, age, drive)
    }
    return mix
  })
}

function shotWave(voice, { extra, drive, gain, harmonies }) {
  const { midi, length: tapLength } = voices[voice]
  const length = tapLength + extra
  const notes = harmonies.map(tone => note(voice, midi + tone.interval, tone.delay, length * tone.length, tone.gain, drive))
  return arrangementWave([note(voice, midi, 0, length, gain, drive), ...notes])
}

function motifWave({ notes, bass, beat, voice = 'pluck' }) {
  const duration = beat * notes.length
  const noteHz = notes.map(pitch)
  const bassHz = bass.map(pitch)
  return wave(duration, time => {
    const n = Math.floor(time / beat)
    const t = time % beat
    const anchor = Math.floor(n / 3)
    const lowT = time % (beat * 3)
    const fade = Math.min(1, time / .035, (duration - time) / .065)
    const high = timbre(voice, tau * t * noteHz[n], t) * Math.min(1, t / .013) * Math.exp(-7 * t)
    const low = Math.sin(tau * lowT * bassHz[anchor]) * Math.min(1, lowT / .15) * Math.exp(-1.9 * lowT)
    const echo = Math.sin(tau * (t + beat) * noteHz[(n + noteHz.length - 1) % noteHz.length]) * Math.exp(-7 * (t + beat))
    return fade * (.108 * high + .068 * low + .053 * echo)
  })
}

export async function writeSounds(path) {
  await mkdir(path, { recursive: true })
  await Promise.all([
    ...Object.entries(cues).map(([id, cue]) => writeFile(path + '/' + id + '.wav', cueWave(id, cue))),
    ...Object.keys(voices).flatMap(voice => shotTiers.map((tier, index) =>
      writeFile(`${path}/shot-${voice}-${index}.wav`, shotWave(voice, tier)))),
    ...Object.entries(motifs).map(([id, notes]) => writeFile(path + '/' + id + '.wav', arrangementWave(notes))),
    ...Object.entries(melodies).map(([id, melody]) => writeFile(path + '/music-' + id + '.wav', motifWave(melody))),
  ])
}
