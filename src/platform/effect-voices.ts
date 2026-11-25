import { soundPath, type Sound } from './audio.ts'

interface EffectPlayer {
  src: string
  volume: number
  readonly paused?: boolean
  play(): void | Promise<void>
}

interface Voice<Player> {
  player: Player
  id?: Sound
  startedAt: number
  priority: number
}

const VOICE_LIMIT = 6
const HIT_INTERVAL_MS = 55
const START_GRACE_MS = 45
const FALLBACK_LENGTH_MS = 900

function priorityFor(id: Sound) {
  if (id.startsWith('warn-')) return 2
  switch (id) {
    case 'hit': case 'ink-dry': case 'post-answer': case 'brass-shutter': return 0
    case 'warning':
    case 'hurt':
    case 'clear':
    case 'homecoming':
    case 'tide-echo':
    case 'charge-ready':
    case 'boss-phase': return 2
    default: return 1
  }
}

export class EffectVoices<Player extends EffectPlayer> {
  private readonly voices: Voice<Player>[] = []
  private lastHit = -Infinity

  constructor(private readonly create: () => Player, private readonly rewind: (player: Player) => void,
    private readonly now: () => number, private readonly path:(id:Sound)=>string=soundPath) {}

  play(id: Sound, gain=1) {
    const now = this.now()
    if (id === 'hit' && now >= this.lastHit && now - this.lastHit < HIT_INTERVAL_MS) return
    const priority = priorityFor(id)
    try {
      const voice = this.findVoice(id, priority, now)
      if (!voice) return
      if (voice.startedAt !== -Infinity) this.rewind(voice.player)
      if (voice.id !== id) {
        voice.player.src = this.path(id)
        voice.id = id
      }
      voice.player.volume = (id === 'warning' ? .44 : id === 'hit' ? .58 : .72) * gain
      voice.startedAt = now
      voice.priority = priority
      const playback = voice.player.play()
      void playback?.catch(() => {})
      if (id === 'hit') this.lastHit = now
    } catch {
      // The platform can decline playback without blocking the game loop.
    }
  }

  stop(filter?:(id:Sound)=>boolean) {
    if(!filter)this.lastHit = -Infinity
    for (const voice of this.voices) {
      if (voice.startedAt === -Infinity || filter && (!voice.id || !filter(voice.id))) continue
      try { this.rewind(voice.player) } catch { /* Keep releasing the other voices. */ }
      voice.startedAt = -Infinity
    }
  }

  private findVoice(id: Sound, priority: number, now: number): Voice<Player> | undefined {
    let free: Voice<Player> | undefined
    let replacement: Voice<Player> | undefined
    for (const voice of this.voices) {
      const age = now - voice.startedAt
      // A native player may still report "paused" while starting the sample.
      const idle = voice.startedAt === -Infinity || (age >= START_GRACE_MS || age < 0) &&
        (voice.player.paused ?? age >= FALLBACK_LENGTH_MS)
      if (idle) {
        if (voice.id === id) return voice
        free ??= voice
      } else if (voice.priority <= priority && (!replacement || voice.priority < replacement.priority ||
        voice.priority === replacement.priority && voice.startedAt < replacement.startedAt)) {
        replacement = voice
      }
    }
    if (free) return free
    if (this.voices.length >= VOICE_LIMIT) return replacement
    const voice = { player: this.create(), startedAt: -Infinity, priority }
    this.voices.push(voice)
    return voice
  }
}
