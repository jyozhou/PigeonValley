import { mkdir, writeFile } from 'node:fs/promises'

const rate = 16000
const tau = Math.PI * 2
const cues = {
  tap: { from: 718, to: 639, duration: .13, gain: .22, voice: 'pluck' },
  charge: { from: 392, to: 728, duration: .32, gain: .24, voice: 'pluck' },
  pipe: { from: 633, to: 627, duration: .16, gain: .19, voice: 'wind' },
  pipeCharge: { from: 358, to: 626, duration: .31, gain: .22, voice: 'wind' },
  chargeLevel: { from: 930, to: 1132, duration: .095, gain: .11, voice: 'bell' },
  hit: { from: 774, to: 453, duration: .075, gain: .13, voice: 'bell' },
  hurt: { from: 218, to: 93, duration: .22, gain: .28, voice: 'pluck' },
  warning: { from: 443, to: 499, duration: .16, gain: .10, voice: 'bell' },
  dry: { from: 311, to: 193, duration: .065, gain: .12, voice: 'pluck' },
  clear: { from: 523, to: 784, duration: .54, gain: .16, voice: 'bell' },
  confirm: { from: 647, to: 810, duration: .085, gain: .12, voice: 'bell' },
}

const melodies = {
  title: { notes: [62, 69, 71, 66, 62, 69, 74, 76, 71, 69, 66, 64], bass: [50, 47, 43, 45], beat: .62 },
  valley: { notes: [64, 67, 69, 71, 74, 71, 69, 67, 69, 71, 67, 64], bass: [52, 48, 55, 50], beat: .45 },
  hollow: { notes: [57, 60, 64, 67, 64, 60, 55, 57, 62, 65, 64, 60], bass: [45, 41, 43, 40], beat: .56 },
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

function motifWave({ notes, bass, beat }) {
  const duration = beat * notes.length
  const noteHz = notes.map(pitch)
  const bassHz = bass.map(pitch)
  return wave(duration, time => {
    const n = Math.floor(time / beat)
    const t = time % beat
    const anchor = Math.floor(n / 3)
    const lowT = time % (beat * 3)
    const fade = Math.min(1, time / .035, (duration - time) / .065)
    const high = timbre('pluck', tau * t * noteHz[n], t) * Math.min(1, t / .013) * Math.exp(-7 * t)
    const low = Math.sin(tau * lowT * bassHz[anchor]) * Math.min(1, lowT / .15) * Math.exp(-1.9 * lowT)
    const echo = Math.sin(tau * (t + beat) * noteHz[(n + noteHz.length - 1) % noteHz.length]) * Math.exp(-7 * (t + beat))
    return fade * (.108 * high + .068 * low + .053 * echo)
  })
}

export async function writeSounds(path) {
  await mkdir(path, { recursive: true })
  await Promise.all([
    ...Object.entries(cues).map(([id, cue]) => writeFile(path + '/' + id + '.wav', cueWave(id, cue))),
    ...Object.entries(melodies).map(([id, melody]) => writeFile(path + '/music-' + id + '.wav', motifWave(melody))),
  ])
}
