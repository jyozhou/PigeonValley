import { mkdir, writeFile } from 'node:fs/promises'

const sounds = {
  tap: { pitch: 554, end: 392, duration: 0.12, gain: 0.22 },
  charge: { pitch: 392, end: 880, duration: 0.26, gain: 0.22 },
  pipe: { pitch: 660, end: 638, duration: 0.19, gain: 0.18 },
  pipeCharge: { pitch: 493, end: 738, duration: 0.32, gain: 0.17 },
  hit: { pitch: 750, end: 460, duration: 0.09, gain: 0.13 },
  hurt: { pitch: 136, end: 77, duration: 0.22, gain: 0.26 },
  clear: { pitch: 523, end: 784, duration: 0.48, gain: 0.18 },
}

export async function writeSounds(path) {
  const rate = 22050
  await mkdir(path, { recursive: true })
  await Promise.all(Object.entries(sounds).map(async ([id, { pitch, end, duration, gain }]) => {
    const samples = Math.round(duration * rate)
    const wav = Buffer.alloc(44 + samples * 2)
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
    wav.writeUInt32LE(wav.length - 44, 40)
    let phase = 0
    for (let index = 0; index < samples; index++) {
      const t = index / samples
      const hz = id === 'clear' ? (t < 0.32 ? pitch : t < 0.62 ? 659 : end) : pitch + (end - pitch) * t
      phase += 2 * Math.PI * hz / rate
      const attack = Math.min(1, index / (rate * 0.008))
      const envelope = attack * (1 - t) ** 2
      const voice = id.startsWith('pipe')
        ? Math.sin(phase) + 0.31 * Math.sin(phase * 3) + 0.1 * Math.sin(phase * 5)
        : Math.sin(phase) + 0.24 * Math.sin(phase * 2) + 0.11 * Math.sin(phase * 3)
      wav.writeInt16LE(Math.round(32767 * gain * envelope * voice), 44 + 2 * index)
    }
    await writeFile(path + '/' + id + '.wav', wav)
  }))
}
